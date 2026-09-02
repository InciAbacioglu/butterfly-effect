// The world is a graph. The engine only ever touches these shapes;
// the visualization renders them. Keep them serializable.

export type NodeType = "root" | "decision" | "event" | "outcome";
export type Influence = "low" | "medium" | "high";

/** A localized string: same meaning, two languages. */
export interface LStr { en: string; tr: string; }

/**
 * Language-independent source for a node's text, so the whole story can be
 * re-translated in place when the user switches language — without regenerating
 * or losing their path.
 */
export interface NodeSource {
  kind: "template" | "root" | "fork";
  title?: LStr;
  descBase?: LStr;
  assume?: LStr;
  details?: [string, number][]; // [DetailBucket, index] refs appended to the base line
  tf?: [number, number];     // [bucketIndex, choiceIndex] into the timeframe pool
  terminal?: boolean;
  rootWhen?: string;         // for the root node
  forkTargetId?: string;     // for a fork's alt node (references the branch point)
}

export interface EventNode {
  id: string;
  title: string;
  description: string;
  type: NodeType;
  /** Human label like "3 weeks", "6 months". */
  timeframe: string;
  /** Monotonic ordering used to lay the graph out as a timeline. */
  timeOrder: number;
  /** Simulation weight (NOT a real-world probability). 0..1 */
  weight: number;
  /** How sure the model is about this branch existing at all. 0..1 -> opacity/distance */
  confidence: number;
  influence: Influence;
  /** "This branch assumes ..." — surfaced in the node panel. */
  assumption?: string;
  domain: string;
  parents: string[];
  children: string[];
  depth: number;
  timelineId: string;
  /** Whether the engine can grow more children from here. */
  expandable: boolean;
  /** Marks the single node the user currently occupies. */
  current?: boolean;
  /** Emotional tone of this chapter (-1 rough .. +1 bright); drives the arc. */
  tone?: number;
  /** Bilingual source, used to re-translate text on language switch. */
  src?: NodeSource;
}

export interface Timeline {
  id: string;
  label: string;
  /** Visual identity — a hue in degrees. */
  hue: number;
  rootId: string;
  createdFrom?: { nodeId: string; original: string; alteration: string };
}

export interface DecisionInput {
  text: string;
  when: string;
  importance: number; // 1..5
}

export interface Simulation {
  seed: number;
  locale: "en" | "tr";
  decision: DecisionInput;
  domain: string;
  subject: string;
  nodes: Record<string, EventNode>;
  timelines: Record<string, Timeline>;
  /** insertion order, used for stable reveal + layout */
  order: string[];
  rootId: string;
}

/** A single sampled endpoint used by the "1,000 futures" field. */
export interface FutureSample {
  title: string;
  weight: number;
  hue: number;
  valence: number; // -1 rough .. +1 bright
}
