import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { POST } from "../app/api/generate/route";

const brief = {
  name: "Transit",
  concept: "A train returns to the same station every twenty minutes.",
  type: "Short Film",
  tones: ["Cinematic", "Mysterious"],
  genre: "Sci-fi",
};
const metadata = {
  titles: ["Transit", "Another Twenty Minutes", "The Last Train"],
  description: "A forgotten station. One last chance to leave.",
  hashtags: ["#Transit", "#SciFi", "#फ़िल्म"],
};

function post(input: unknown = brief) {
  return POST(new Request("http://localhost/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof input === "string" ? input : JSON.stringify(input),
  }));
}

function candidate(output: unknown) {
  const parts = [{ thought: true, text: "discard" }, { text: JSON.stringify(output) }];
  return Response.json({ candidates: [{ content: { parts }, finishReason: "STOP" }] });
}

let now = Date.now();
const originalKey = process.env.GEMINI_API_KEY;
beforeEach(() => {
  // Start each test in a fresh request window, with no real keys or network calls.
  now += 60_001;
  mock.method(Date, "now", () => now);
  process.env.GEMINI_API_KEY = "test-only";
});
afterEach(() => {
  mock.restoreAll();
  if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
  else process.env.GEMINI_API_KEY = originalKey;
});

test("invalid briefs and oversized requests fail before reaching the provider", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => candidate(metadata));
  for (const fields of [
    { concept: "   " }, { concept: "a".repeat(1501) }, { type: "Unknown" },
    { tones: ["Minimal", "Minimal"] }, { tones: [] }, { tones: ["Loud"] },
    { name: "a".repeat(101) }, { genre: "a".repeat(121) },
  ]) {
    assert.equal((await post({ ...brief, ...fields })).status, 400);
  }
  assert.equal((await post("{")).status, 400);
  assert.equal((await post("x".repeat(13_000))).status, 413);
  assert.equal(fetch.mock.callCount(), 0);
});

test("missing key produces an explicit error instead of sample output", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => candidate(metadata));
  delete process.env.GEMINI_API_KEY;
  const result = await post();
  assert.equal(result.status, 503);
  assert.equal((await result.json()).code, "unconfigured");
  assert.equal(fetch.mock.callCount(), 0);
});

test("the route requests structured JSON, forwards only the brief and returns clean copy", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => candidate({ ...metadata, extra: "ignored" }));
  const result = await post({ ...brief, extra: "ignored" });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), metadata);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.doesNotMatch(String(url), /test-only/);
  assert.equal(new Headers(options?.headers).get("x-goog-api-key"), "test-only");
  const payload = JSON.parse(String(options?.body));
  assert.deepEqual(JSON.parse(payload.contents[0].parts[0].text), brief);
  assert.equal(payload.generationConfig.responseMimeType, "application/json");
  assert.equal(payload.generationConfig.responseJsonSchema.properties.titles.maxItems, 3);
});

test("malformed, duplicate and out-of-range provider output is rejected", async (t) => {
  let output: unknown;
  t.mock.method(globalThis, "fetch", () => candidate(output));
  for (const fields of [
    { titles: ["A"] }, { titles: ["A", "a", "B"] }, { titles: ["A", "B", "c".repeat(101)] },
    { description: "" }, { hashtags: ["#bad tag"] }, { hashtags: ["#" + "x".repeat(60)] },
    { hashtags: Array.from({ length: 21 }, (_, i) => "#tag" + i) },
  ]) {
    output = { ...metadata, ...fields };
    assert.equal((await post()).status, 502);
  }
});

test("provider errors are sanitized and quota errors are actionable", async (t) => {
  let status = 403;
  t.mock.method(globalThis, "fetch", () => new Response("private provider details", { status }));
  const rejected = await post();
  assert.equal(rejected.status, 503);
  assert.doesNotMatch(await rejected.text(), /private provider details/);
  status = 429;
  const limited = await post();
  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).code, "rate_limit");
});

test("bursts are throttled before requesting more tokens", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => candidate(metadata));
  for (let i = 0; i < 10; i++) assert.equal((await post()).status, 200);
  assert.equal((await post()).status, 429);
  assert.equal(fetch.mock.callCount(), 10);
  now += 60_001;
  assert.equal((await post()).status, 200);
});
