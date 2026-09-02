import type { DecisionInput } from "./types";

// Completed stories, kept locally so a viewer can revisit their past universes.
export interface StoryRecord {
  id: string;
  input: DecisionInput;
  seed: number;
  locale: "en" | "tr";
  endingTitle: string;
  choices: number[]; // child index at each step, to replay the exact path
  when: number; // saved-at timestamp
}

const KEY = "be-stories";
const MAX = 16;

export function loadStories(): StoryRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveStory(rec: StoryRecord): StoryRecord[] {
  try {
    const all = loadStories().filter((r) => r.id !== rec.id);
    all.unshift(rec);
    const trimmed = all.slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(trimmed));
    return trimmed;
  } catch {
    return loadStories();
  }
}

export function clearStories(): StoryRecord[] {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  return [];
}

export function storyId(seed: number, choices: number[]): string {
  return `${seed}:${choices.join("-")}`;
}
