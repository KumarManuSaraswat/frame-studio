import { GenerationError, generateMetadata, parseBrief } from "../../../lib/provider";

export const maxDuration = 30;

// A best-effort burst guard per function instance. Keep a provider quota too.
const requests = new Map<string, number>();
let resetAt = 0;
function checkLimit(request: Request) {
  if (Date.now() >= resetAt) {
    requests.clear();
    resetAt = Date.now() + 60_000;
  }
  const ip = process.env.VERCEL ? request.headers.get("x-vercel-forwarded-for") : null;
  const client = ip || "local";
  const count = requests.get(client) ?? 0;
  if (count >= 10 || (!count && requests.size >= 1000)) {
    throw new GenerationError(429, "rate_limit", "Too many requests. Wait a minute and try again.");
  }
  requests.set(client, count + 1);
}

async function readBrief(request: Request) {
  if (!request.body || request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    throw new GenerationError(415, "invalid_input", "Send a creative brief as JSON.");
  }
  // Also bound chunked requests without a Content-Length header.
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 12_288) {
      await reader.cancel();
      throw new GenerationError(413, "invalid_input", "The brief is too large. Shorten it and try again.");
    }
    body += decoder.decode(value, { stream: true });
  }
  try {
    return parseBrief(JSON.parse(body + decoder.decode()));
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    throw new GenerationError(400, "invalid_input", "The creative brief contains invalid JSON.");
  }
}

export async function POST(request: Request) {
  try {
    const brief = await readBrief(request);
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) {
      throw new GenerationError(503, "unconfigured", "Live generation needs a Gemini API key. Open the sample to explore the workflow.");
    }
    checkLimit(request);
    const result = await generateMetadata(brief, key);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof GenerationError) {
      return Response.json({ code: error.code, error: error.message }, { status: error.status });
    }
    return Response.json({ code: "unavailable", error: "Generation failed. Please try again." }, { status: 500 });
  }
}
