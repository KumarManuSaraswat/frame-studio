import type { ContentType, Idea, Release } from "./types";

export const ARTWORK = ["afterlight", "static-hearts", "blue-hour", "between-worlds", "last-signal", "solstice", "bloom"]
  .map(slug => "/art/" + slug + ".webp");

const shared = ["YouTube metadata", "Distribution links"];
const tasks: Record<ContentType, string[]> = {
  Song: ["Final audio master", "Album artwork", "Artist credits", ...shared],
  "Music Video": ["Final video export", "Cover artwork", "Artist credits", "Captions", ...shared],
  "Short Film": ["Final film export", "Cover artwork", "Trailer", "Credits", ...shared],
  Trailer: ["Final trailer export", "Cover artwork", "End card", ...shared],
};

export function tasksFor(type: ContentType) {
  return tasks[type];
}

export function readiness(release: Release) {
  const list = tasksFor(release.type);
  return Math.round(list.filter(task => release.completed.includes(task)).length / list.length * 100);
}

// Calendar dates stay local. Comparing UTC midnights avoids rounding around DST.
export function dateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function today() {
  return dateKey(new Date());
}

export function daysUntil(date: string, from = today()) {
  return (Date.parse(date) - Date.parse(from)) / 86400000;
}

export function countdown(date: string) {
  const days = daysUntil(date);
  if (!date) return "No date";
  if (days < 0) return Math.abs(days) + (days === -1 ? " day overdue" : " days overdue");
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return "In " + days + " days";
}

export function formatDate(date: string, withYear = true) {
  if (!date) return "No date set";
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: withYear ? "numeric" : undefined,
  });
}

export function relativeTime(iso: string) {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + "m ago";
  if (minutes < 1440) return Math.floor(minutes / 60) + "h ago";
  if (minutes < 10080) return Math.floor(minutes / 1440) + "d ago";
  return formatDate(dateKey(new Date(iso)), false);
}

export function effectiveDate(release: Release) {
  return release.status === "Published" ? release.publishedDate : release.plannedDate;
}

export function isUpcoming(release: Release) {
  return release.status !== "Published" && release.plannedDate >= today();
}

export function byDate(a: Release, b: Release) {
  return (effectiveDate(a) || "9999").localeCompare(effectiveDate(b) || "9999");
}

export function blankRelease(idea?: Idea): Release {
  const now = new Date().toISOString();
  const type = idea?.type ?? "Short Film";
  return {
    id: crypto.randomUUID(),
    title: idea?.titles[idea.selected] ?? "",
    type,
    description: idea?.description ?? "",
    name: idea?.name ?? "",
    genre: idea?.genre ?? "",
    tones: idea?.tones ?? [],
    concept: idea?.concept ?? "",
    hashtags: idea?.hashtags ?? [],
    artwork: ARTWORK[idea?.source === "sample" && idea.name === "Dead Air" ? 4 :
      {"Short Film":0, "Song":1, "Music Video":2, "Trailer":4}[type]],
    status: "Idea",
    plannedDate: "",
    publishedDate: "",
    platforms: ["YouTube"],
    completed: idea?.description.trim() ? ["YouTube metadata"] : [],
    ideaId: idea?.id,
    source: idea?.source,
    createdAt: now,
    updatedAt: now,
  };
}
