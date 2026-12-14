import { ARTWORK, dateKey, tasksFor } from "./releases";
import type { Brief, Idea, Metadata, Release, Workspace } from "./types";

export const EXAMPLE: Brief = {
  name: "Dead Air",
  type: "Short Film",
  concept: "A lonely astronaut receives a mysterious radio signal from an abandoned planet. The voice on the other end is her own.",
  genre: "Science fiction",
  tones: ["Cinematic", "Mysterious"],
};

export const SAMPLE: Metadata = {
  titles: [
    "Dead Air | A Sci-Fi Short Film",
    "She Heard Her Own Voice From an Empty Planet",
    "Dead Air — A Transmission From Tomorrow",
  ],
  description: "On her last orbit before the journey home, an astronaut hears her own voice on a radio channel that’s been silent for decades.\n\nDead Air is a sci-fi short about isolation and the cost of answering a call. Listen with headphones for the faint signals between transmissions.",
  hashtags: ["#DeadAir", "#SciFi", "#ShortFilm", "#Space", "#PsychologicalThriller"],
};

type Seed = Pick<Release, "title" | "type" | "status" | "description" | "concept" | "genre" | "tones" | "hashtags" | "platforms"> & {
  offset: number;
  remaining: string[];
};

const projects: Seed[] = [
  {
    title: "Afterlight", type: "Short Film", status: "Scheduled", offset: 3,
    genre: "Science fiction", tones: ["Cinematic", "Emotional"],
    concept: "A surveyor on a dying moon must decide which memories of home will survive the last sunset.",
    description: "In the final hour of daylight, one surveyor crosses a valley that will never see another sunrise. With space for just one more recording, what should she send home?\n\nA short science fiction film about the things we choose to carry.",
    hashtags: ["#Afterlight", "#ShortFilm", "#SciFi"], platforms: ["YouTube", "Vimeo"],
    remaining: ["Trailer", "Distribution links"],
  },
  {
    title: "Static Hearts", type: "Song", status: "In Production", offset: 8,
    genre: "Electronic pop", tones: ["Energetic"],
    concept: "An electric pulse and a voice caught in a loop after a breakup.",
    description: "Static Hearts pairs a broken vocal loop with a driving four-on-the-floor beat. The sound of replaying one last conversation all the way to the end of the night.",
    hashtags: ["#StaticHearts", "#Electronic", "#SynthPop"], platforms: ["Spotify", "Apple Music", "YouTube"],
    remaining: ["Artist credits", "Distribution links"],
  },
  {
    title: "Blue Hour", type: "Music Video", status: "Scheduled", offset: 12,
    genre: "Ambient", tones: ["Minimal", "Emotional"],
    concept: "A coastal walk in the minutes between night and dawn, scored for piano and tide.",
    description: "Day breaks slowly over the headland. In this single-take video for Blue Hour, each piano note lands a little closer to the rhythm of the waves.",
    hashtags: ["#BlueHour", "#AmbientMusic", "#MusicVideo"], platforms: ["YouTube", "Instagram"],
    remaining: [],
  },
  {
    title: "Between Worlds", type: "Short Film", status: "Idea", offset: 19,
    genre: "Magical realism", tones: ["Cinematic", "Mysterious"],
    concept: "Every summer a path through a meadow leads to the same afternoon in childhood.",
    description: "Mira knows the path through the fields by heart. This summer it leads her to the house that vanished when she was ten. An experimental short about the strange geography of memory.",
    hashtags: ["#BetweenWorlds", "#ExperimentalFilm", "#IndieFilm"], platforms: ["YouTube", "Vimeo"],
    remaining: ["Final film export", "Trailer", "Credits", "Distribution links"],
  },
  {
    title: "The Last Signal", type: "Trailer", status: "Ready", offset: 28,
    genre: "Psychological thriller", tones: ["Mysterious"],
    concept: "A remote mountain relay tower starts broadcasting the names of the missing.",
    description: "At 3:07 every morning the tower broadcasts a new name. Tonight the operator recognizes it. Watch the official trailer for The Last Signal.",
    hashtags: ["#TheLastSignal", "#Thriller", "#OfficialTrailer"], platforms: ["YouTube", "Instagram"],
    remaining: [],
  },
  {
    title: "Solstice", type: "Music Video", status: "Published", offset: -8,
    genre: "Indie rock", tones: ["Inspirational"],
    concept: "Two friends set out to drive the length of the desert on the longest day of the year.",
    description: "A dusty windscreen and a guitar through a tiny speaker. Follow two friends west in the official music video for Solstice, shot on the longest day of summer.",
    hashtags: ["#Solstice", "#IndieRock", "#MusicVideo"], platforms: ["YouTube", "Instagram"],
    remaining: [],
  },
  {
    title: "Bloom", type: "Song", status: "Published", offset: -22,
    genre: "Dream pop", tones: ["Emotional", "Minimal"],
    concept: "An acoustic love letter to the first days of spring.",
    description: "A soft guitar figure opens into a choir of layered voices. Bloom is a song about the quiet return of hope after a long winter.",
    hashtags: ["#Bloom", "#DreamPop", "#Acoustic"], platforms: ["Spotify", "Apple Music", "YouTube"],
    remaining: [],
  },
];

export function seedWorkspace(now = new Date()): Workspace {
  function shifted(days: number) {
    const copy = new Date(now);
    copy.setDate(copy.getDate() + days);
    return copy;
  }
  function idea(hoursAgo: number, content: Brief & Metadata): Idea {
    return { ...content, id: "idea-" + hoursAgo, source: "sample", selected: 0, updatedAt: new Date(+now - hoursAgo * 3600000).toISOString() };
  }
  return {
    version: 1,
    releases: projects.map(({ offset, remaining, ...project }, i) => ({
      ...project, id: "release-" + i, name: project.title, artwork: ARTWORK[i],
      completed: tasksFor(project.type).filter(task => !remaining.includes(task)),
      plannedDate: dateKey(shifted(offset)),
      publishedDate: project.status === "Published" ? dateKey(shifted(offset)) : "",
      createdAt: shifted(offset - 35).toISOString(),
      updatedAt: shifted(Math.min(-i, offset)).toISOString(),
    })),
    ideas: [
      idea(2, {
        name: "Neon Silence", type: "Music Video", genre: "Synthwave", tones: ["Cinematic"],
        concept: "A dancer takes over the empty streets of the city after the last train leaves.",
        titles: ["Neon Silence | Official Music Video", "After the Last Train — Neon Silence", "Neon Silence • Midnight Session"],
        description: "The trains have stopped and the lights are still on. A dancer traces a route through an empty city to the beat of Neon Silence.",
        hashtags: ["#NeonSilence", "#Synthwave", "#MusicVideo"],
      }),
      idea(5, {
        name: "Echoes of Earth", type: "Short Film", genre: "Documentary", tones: ["Minimal"],
        concept: "A field recordist collects endangered natural sounds to leave to her daughter.",
        titles: ["Echoes of Earth | Documentary Short", "The Sounds We Leave Behind", "A Library of Vanishing Sounds"],
        description: "What will a forest sound like in fifty years? A sound recordist travels from a tidal marsh to an ancient forest to build an archive for her daughter.",
        hashtags: ["#EchoesOfEarth", "#Soundscape", "#ShortFilm"],
      }),
      idea(26, {
        name: "Velvet Static", type: "Song", genre: "Lo-fi", tones: ["Emotional"],
        concept: "An old cassette of a family piano becomes the backbone of a late-night beat.",
        titles: ["Velvet Static — Official Audio", "Velvet Static | Cassette Sessions", "From a Family Tape to Velvet Static"],
        description: "Listen for the click of the cassette at the very beginning. A slow beat built around an old recording of our family piano.",
        hashtags: ["#VelvetStatic", "#LoFi", "#BeatTape"],
      }),
    ],
  };
}
