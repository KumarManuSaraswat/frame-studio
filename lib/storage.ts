import { seedWorkspace } from "./seed";
import { CONTENT_TYPES, STATUSES, type Workspace } from "./types";

export const STORAGE_KEY = "frame.workspace.v1";

export function parseWorkspace(raw: string): Workspace {
  const value: Workspace = JSON.parse(raw);
  const strings = (list: unknown) => Array.isArray(list) && list.every(item => typeof item === "string");
  if (
    value?.version !== 1 || !Array.isArray(value.ideas) || !Array.isArray(value.releases) ||
    ![...value.releases, ...value.ideas].every(item =>
      CONTENT_TYPES.includes(item.type) && strings(item.hashtags) && strings(item.tones) &&
      strings([item.id, item.name, item.genre, item.concept, item.description, item.updatedAt])
    ) ||
    !value.ideas.every(i => strings(i.titles) && i.titles.length === 3 && [0,1,2].includes(i.selected)) ||
    !value.releases.every(r => STATUSES.includes(r.status) && strings(r.completed) && strings(r.platforms) &&
      strings([r.title, r.plannedDate, r.publishedDate, r.artwork]) &&
      (r.artwork.startsWith("/art/") || r.artwork.startsWith("data:image/")))
  ) throw new Error("Unsupported workspace");
  return value;
}

export function persist(value: Workspace) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}

export function loadWorkspace() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== null) return parseWorkspace(raw);
  const fresh = seedWorkspace();
  persist(fresh);
  return fresh;
}
