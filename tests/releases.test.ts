import assert from "node:assert/strict";
import { test } from "node:test";
import { blankRelease, byDate, countdown, dateKey, daysUntil, isUpcoming, readiness, tasksFor } from "../lib/releases";
import { CONTENT_TYPES, type Idea, type Release } from "../lib/types";

test("readiness counts only completed tasks for the current medium", () => {
  for (const type of CONTENT_TYPES) {
    const release = { ...blankRelease(), type };
    const tasks = tasksFor(type);
    assert.equal(readiness(release), 0);
    release.completed = [...tasks.slice(0, 4), tasks[0], "Unrelated task"];
    assert.equal(readiness(release), type === "Song" || type === "Trailer" ? 80 : 67);
    assert.equal(readiness({ ...release, completed: tasks }), 100);
  }
});

test("countdowns use local calendar days and upcoming releases sort by their actual dates", () => {
  const now = new Date();
  const day = (offset: number) => dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset));
  assert.equal(daysUntil("2028-03-01", "2028-02-28"), 2);
  assert.deepEqual([-2, -1, 0, 1, 2].map((n) => countdown(day(n))),
    ["2 days overdue", "1 day overdue", "Today", "Tomorrow", "In 2 days"]);
  const undated = blankRelease();
  const overdue = { ...blankRelease(), plannedDate: day(-1) };
  const today = { ...blankRelease(), plannedDate: day(0) };
  const next = { ...blankRelease(), plannedDate: day(1) };
  const past: Release = { ...blankRelease(), status: "Published", plannedDate: day(2), publishedDate: day(-2) };
  const sorted = [next, undated, today, past, overdue].sort(byDate);
  assert.deepEqual(sorted, [past, overdue, today, next, undated]);
  assert.deepEqual(sorted.filter(isUpcoming), [today, next]);
});

test("creating a release transfers the selected title, editable metadata and original brief", () => {
  const idea: Idea = {
    id: "a", selected: 1, source: "sample", updatedAt: new Date().toISOString(),
    titles: ["Static", "Static — Radio Edit", "Last Broadcast"], description: "An edited description.",
    hashtags: ["#Static", "#Radio"], name: "Static", concept: "A radio plays songs from the future.",
    genre: "Ambient", type: "Song", tones: ["Mysterious", "Minimal"],
  };
  const release = blankRelease(idea);
  assert.notEqual(release.id, idea.id);
  assert.equal(release.ideaId, idea.id);
  assert.equal(release.title, idea.titles[1]);
  for (const field of ["name", "concept", "genre", "type", "tones", "description", "hashtags", "source"] as const) {
    assert.deepEqual(release[field], idea[field]);
  }
  assert.equal(release.status, "Idea");
  assert.deepEqual(release.completed, ["YouTube metadata"]);
  assert.equal(readiness(release), 20);
});
