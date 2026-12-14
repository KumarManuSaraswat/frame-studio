export const CONTENT_TYPES = ["Song", "Music Video", "Short Film", "Trailer"] as const;
export const TONES = ["Cinematic", "Emotional", "Energetic", "Mysterious", "Minimal", "Inspirational"] as const;
export const STATUSES = ["Idea", "In Production", "Ready", "Scheduled", "Published"] as const;

export type ContentType = (typeof CONTENT_TYPES)[number];
export type Tone = (typeof TONES)[number];
export type Status = (typeof STATUSES)[number];

export type Brief = {
  name: string;
  concept: string;
  type: ContentType;
  tones: Tone[];
  genre: string;
};

export type Metadata = {
  titles: [string, string, string];
  description: string;
  hashtags: string[];
};

export type Idea = Brief & Metadata & {
  id: string;
  selected: number;
  source: "sample" | "ai";
  updatedAt: string;
};

export type Release = Brief & {
  id: string;
  title: string;
  description: string;
  hashtags: string[];
  artwork: string;
  status: Status;
  plannedDate: string;
  publishedDate: string;
  platforms: string[];
  completed: string[];
  createdAt: string;
  updatedAt: string;
  ideaId?: string;
  source?: "sample" | "ai";
};

export type Workspace = {
  version: 1;
  ideas: Idea[];
  releases: Release[];
};
