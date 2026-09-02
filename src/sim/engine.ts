import type {
  DecisionInput, EventNode, FutureSample, NodeType, Simulation, Timeline,
} from "./types";
import {
  CONTINUATION, ENDINGS, detectDomain, fillPlaceholders, pickCity, pickDetailRef,
  pickForwardRef, resolve, resolveDetail, type Domain, type Locale, type Template,
} from "./knowledge";
import {
  hashString, makeRng, pickWeighted, range, shuffle, type Rng,
} from "./rng";

const BASE_HUE = 152; // electric green — timeline A
const TIMEFRAMES: Record<Locale, string[][]> = {
  en: [
    ["now"],
    ["tomorrow", "this week", "in a few days"],
    ["in 2 weeks", "in a month", "weeks from now"],
    ["in 3 months", "in 6 months", "months from now"],
    ["in a year", "in 1–2 years"],
    ["in 3 years", "in 5 years", "years from now"],
  ],
  tr: [
    ["şimdi"],
    ["yarın", "bu hafta", "birkaç gün içinde"],
    ["2 hafta içinde", "bir ay içinde", "haftalar sonra"],
    ["3 ay içinde", "6 ay içinde", "aylar sonra"],
    ["bir yıl içinde", "1–2 yıl içinde"],
    ["3 yıl içinde", "5 yıl içinde", "yıllar sonra"],
  ],
};

// Timeframes are stored as a language-independent [bucket, choice] ref (the two
// languages share the same shape) so they can be re-resolved on a language switch.
function tfRef(depth: number, rng: Rng): [number, number] {
  const b = Math.min(depth, TIMEFRAMES.en.length - 1);
  return [b, Math.floor(rng() * TIMEFRAMES.en[b].length)];
}
function resolveTf(ref: [number, number], locale: Locale): string {
  const bucket = TIMEFRAMES[locale][ref[0]];
  return bucket[ref[1]] ?? bucket[0];
}

// Resolve (or re-resolve) a node's visible text from its language-independent
// source. Used both at creation and when switching language.
function applyNodeText(node: EventNode, sim: Simulation) {
  const src = node.src;
  if (!src) return;
  const loc = sim.locale;
  const city = pickCity(sim.seed);
  const subj = sim.subject;
  if (src.kind === "root") {
    node.description = loc === "tr"
      ? "Diğer her şeyin büyüdüğü o tek, küçük an."
      : "The single, small moment everything else grows from.";
    node.timeframe = whenLabel(src.rootWhen ?? "today", loc);
    return; // title is the user's own words — never translated
  }
  if (src.kind === "fork") {
    const tt = src.forkTargetId ? sim.nodes[src.forkTargetId]?.title ?? "" : "";
    node.description = loc === "tr"
      ? `"${tt}" anında farklı seçtiğin bir dal.`
      : `A branch where you chose differently at "${tt}".`;
    node.assumption = loc === "tr"
      ? "Alternatif bir zaman çizgisi — sonrasındaki her şey yeni bir simülasyon."
      : "An alternate timeline — everything downstream is a fresh simulation.";
    if (src.tf) node.timeframe = resolveTf(src.tf, loc);
    return; // title is the user's alteration text
  }
  node.title = fillPlaceholders(resolve(src.title!, loc), subj, city);
  const base = fillPlaceholders(resolve(src.descBase!, loc), subj, city);
  const extra = src.details?.length
    ? " " + src.details.map((d) => resolveDetail(d, loc)).join(" ")
    : "";
  node.description = src.terminal ? base : base + extra;
  if (src.tf) node.timeframe = resolveTf(src.tf, loc);
  node.assumption = src.assume ? resolve(src.assume, loc) : undefined;
}

// Every node gets its own deterministic rng derived from the seed + its id,
// so regenerating the same simulation reproduces the same universe exactly.
function nodeRng(sim: Simulation, id: string): Rng {
  return makeRng(hashString(id) ^ sim.seed);
}

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

function templateToNode(
  sim: Simulation, domain: Domain, tpl: Template, opts: {
    depth: number; timelineId: string; parentId: string | null;
    type: NodeType; baseWeight: number; faint?: boolean; terminal?: boolean;
  },
): EventNode {
  const id = makeId(opts.timelineId);
  const rng = nodeRng(sim, id);
  const jitter = range(rng, 0.85, 1.15);
  const weight = Math.max(0.04, Math.min(1, opts.baseWeight * tpl.weight * jitter * (opts.faint ? 0.4 : 1)));
  // Confidence fades with depth — deeper futures are more speculative.
  const confidence = Math.max(0.12, 1 - opts.depth * 0.14 - (opts.faint ? 0.25 : 0)) * range(rng, 0.92, 1.05);
  const tf = tfRef(opts.depth, rng);
  // Endings carry their own full prose; other chapters get a contextual tone
  // sentence plus (usually) a forward-looking beat, so each reads as a paragraph.
  let details: [string, number][] | undefined;
  if (!opts.terminal) {
    details = [pickDetailRef(tpl.valence, tpl.influence, opts.depth, rng(), rng())];
    if (rng() < 0.8) details.push(pickForwardRef(rng()));
  }

  const node: EventNode = {
    id,
    title: "",
    description: "",
    type: opts.type,
    timeframe: "",
    timeOrder: opts.depth,
    weight,
    confidence: Math.max(0.1, Math.min(1, confidence)),
    influence: tpl.influence,
    domain: domain.id,
    parents: opts.parentId ? [opts.parentId] : [],
    children: [],
    depth: opts.depth,
    timelineId: opts.timelineId,
    expandable: !opts.terminal, // endings are terminal; everything else grows on
    tone: tpl.valence,
    src: {
      kind: "template", title: tpl.title, descBase: tpl.desc,
      assume: tpl.assumption, details, tf, terminal: !!opts.terminal,
    },
  };
  applyNodeText(node, sim);
  return node;
}

function domainOf(sim: Simulation): Domain {
  return detectDomain(sim.decision.text);
}

// The story is long but finite: the domain arc (depth 1–5) flows into "later
// life" bridge chapters, and from depth MIN_END on, an *ending* can appear as a
// choice — more likely the deeper you go, and forced by MAX_END. So a story
// takes at least MIN_END choices to finish and never runs past MAX_END.
const MIN_END = 6;
const MAX_END = 10;

function makeChild(
  sim: Simulation, domain: Domain, tpl: Template, node: EventNode,
  type: NodeType, terminal: boolean, faint = false,
): string {
  const child = templateToNode(sim, domain, tpl, {
    depth: node.depth + 1, timelineId: node.timelineId,
    parentId: node.id, type, baseWeight: node.weight, terminal, faint,
  });
  sim.nodes[child.id] = child;
  sim.order.push(child.id);
  node.children.push(child.id);
  return child.id;
}

// The accumulated emotional tone of the path leading to a node.
function pathMood(sim: Simulation, node: EventNode): number {
  let sum = 0, cnt = 0;
  let cur: EventNode | undefined = node;
  const guard = new Set<string>();
  while (cur && !guard.has(cur.id)) {
    guard.add(cur.id);
    if (typeof cur.tone === "number") { sum += cur.tone; cnt += 1; }
    cur = cur.parents[0] ? sim.nodes[cur.parents[0]] : undefined;
  }
  return cnt ? sum / cnt : 0;
}

function weightedIndex(rng: Rng, weights: number[]): number {
  const total = weights.reduce((s, w) => s + Math.max(0.001, w), 0);
  let r = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= Math.max(0.001, weights[i]);
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

// Endings that fit the mood of the path taken — a bright journey earns brighter
// finales, a hard one earns rougher ones — so where a story lands feels earned.
function pickEndings(rng: Rng, mood: number, n: number): Template[] {
  const pool = ENDINGS.slice();
  const chosen: Template[] = [];
  for (let k = 0; k < n && pool.length; k++) {
    const idx = weightedIndex(rng, pool.map((e) => 0.25 + Math.max(0, 1 - Math.abs(e.valence - mood))));
    chosen.push(pool[idx]);
    pool.splice(idx, 1);
  }
  return chosen;
}

function growChildren(sim: Simulation, node: EventNode, domain: Domain): string[] {
  if (node.children.length > 0 || !node.expandable) return [];
  const childDepth = node.depth + 1;
  const rng = nodeRng(sim, node.id + "#grow");
  const isRoot = node.type === "root";
  const importance = sim.decision.importance;
  const newIds: string[] = [];

  const pickDistinct = (poolIn: Template[], n: number) => {
    const filtered = poolIn.filter((tp) => resolve(tp.title, sim.locale) !== node.title);
    const pool = filtered.length >= n ? filtered : poolIn;
    return shuffle(rng, pool.slice()).slice(0, n);
  };

  // The story has run long enough — it must conclude. Offer only endings, in
  // tones that fit the path taken.
  if (childDepth >= MAX_END) {
    for (const tpl of pickEndings(rng, pathMood(sim, node), 2)) {
      newIds.push(makeChild(sim, domain, tpl, node, "outcome", true));
    }
    return newIds;
  }

  // A clear handful of next steps.
  let count = 2;
  if (rng() < 0.3 + importance * 0.05 + node.weight * 0.15) count = 3;
  if (isRoot && importance >= 4) count = 3;

  const withinArc = node.depth < domain.stages.length;
  const basePool = withinArc ? domain.stages[node.depth].templates : CONTINUATION;
  count = Math.min(count, basePool.length);
  const childType: NodeType = node.depth === 0 ? "decision" : "event";
  for (const tpl of pickDistinct(basePool, count)) {
    newIds.push(makeChild(sim, domain, tpl, node, childType, false));
  }

  // Deep enough that a natural conclusion may present itself.
  if (childDepth >= MIN_END) {
    const endProb = 0.14 + (childDepth - MIN_END) * 0.2;
    if (rng() < endProb) {
      const [tpl] = pickEndings(rng, pathMood(sim, node), 1);
      newIds.push(makeChild(sim, domain, tpl, node, "outcome", true));
    }
  }

  // One faint "it could have gone otherwise" branch, only at the very origin —
  // keeps every later step's choices coherent rather than noisy.
  if (isRoot) {
    const tpl = pickWeighted(rng, domain.abandon, (tp) => tp.weight);
    newIds.push(makeChild(sim, domain, tpl, node, "event", false, true));
  }

  return newIds;
}

// Grow the whole subtree beneath a node up to `toDepth`.
function growToDepth(sim: Simulation, rootId: string, toDepth: number, domain: Domain) {
  let frontier = [rootId];
  while (frontier.length) {
    const next: string[] = [];
    for (const id of frontier) {
      const node = sim.nodes[id];
      if (!node || node.depth >= toDepth) continue;
      const kids = growChildren(sim, node, domain);
      next.push(...kids);
    }
    frontier = next;
  }
}

export function generateSimulation(input: DecisionInput, seedOverride?: number, locale: Locale = "en"): Simulation {
  const seed = seedOverride ?? (hashString(input.text + "|" + input.when + "|" + input.importance) >>> 0);
  const domain = detectDomain(input.text);
  const subject = domain.extractSubject(input.text, locale);

  const sim: Simulation = {
    seed,
    locale,
    decision: input,
    domain: domain.id,
    subject,
    nodes: {},
    timelines: {},
    order: [],
    rootId: "",
  };

  const tlLabel = locale === "tr" ? "Zaman Çizgisi A" : "Timeline A";
  const mainTl: Timeline = { id: "A", label: tlLabel, hue: BASE_HUE, rootId: "" };
  sim.timelines.A = mainTl;

  const rootId = makeId("A");
  const root: EventNode = {
    id: rootId,
    title: input.text.trim() || (locale === "tr" ? "Küçük bir karar" : "One small decision"),
    description: "",
    type: "root",
    timeframe: "",
    timeOrder: 0,
    weight: 1,
    confidence: 1,
    influence: input.importance >= 4 ? "high" : input.importance >= 2 ? "medium" : "low",
    domain: domain.id,
    parents: [],
    children: [],
    depth: 0,
    timelineId: "A",
    expandable: true,
    current: true,
    src: { kind: "root", rootWhen: input.when },
  };
  applyNodeText(root, sim);
  sim.nodes[rootId] = root;
  sim.order.push(rootId);
  sim.rootId = rootId;
  mainTl.rootId = rootId;

  // Generate an initial neighbourhood; the rest grows as the user explores.
  growToDepth(sim, rootId, 3, domain);
  return sim;
}

function whenLabel(when: string, locale: Locale): string {
  const map: Record<Locale, Record<string, string>> = {
    en: { today: "today", yesterday: "yesterday", "last-week": "last week", "long-ago": "long ago" },
    tr: { today: "bugün", yesterday: "dün", "last-week": "geçen hafta", "long-ago": "uzun zaman önce" },
  };
  return map[locale][when] ?? (locale === "tr" ? "o an" : "the moment");
}

// "EXPLORE THIS PATH" — ensure a node has descendants, growing if needed.
export function expandNode(sim: Simulation, nodeId: string): string[] {
  const node = sim.nodes[nodeId];
  if (!node) return [];
  const domain = domainOf(sim);
  if (node.children.length > 0) {
    // Already has children — deepen the most promising one instead.
    const best = node.children
      .map((id) => sim.nodes[id])
      .filter((n) => n && n.expandable && n.children.length === 0)
      .sort((a, b) => b.weight - a.weight)[0];
    if (best) return growChildren(sim, best, domain);
    return [];
  }
  return growChildren(sim, node, domain);
}

// Move the "YOU ARE HERE" marker.
export function setCurrent(sim: Simulation, nodeId: string) {
  for (const id of sim.order) if (sim.nodes[id].current) sim.nodes[id].current = false;
  if (sim.nodes[nodeId]) sim.nodes[nodeId].current = true;
}

// Make sure a node has next steps to choose from (the story never dead-ends).
export function ensureChildren(sim: Simulation, nodeId: string): string[] {
  const node = sim.nodes[nodeId];
  if (!node || node.children.length > 0) return [];
  return growChildren(sim, node, domainOf(sim));
}

// Re-translate an entire simulation in place when the user switches language —
// preserving the whole tree, the explored path, forks, and current position.
export function retranslate(sim: Simulation, locale: Locale) {
  if (sim.locale === locale) return;
  sim.locale = locale;
  const domain = detectDomain(sim.decision.text);
  sim.subject = domain.extractSubject(sim.decision.text, locale);
  for (const tl of Object.values(sim.timelines)) {
    tl.label = (locale === "tr" ? "Zaman Çizgisi " : "Timeline ") + tl.id;
  }
  // Non-forks first, so a fork's description can read its (retranslated) target.
  for (const id of sim.order) {
    const n = sim.nodes[id];
    if (n.src && n.src.kind !== "fork") applyNodeText(n, sim);
  }
  for (const id of sim.order) {
    const n = sim.nodes[id];
    if (n.src && n.src.kind === "fork") applyNodeText(n, sim);
  }
}

// The path from the origin down to a node — the story so far.
export function pathTo(sim: Simulation, nodeId: string): EventNode[] {
  const out: EventNode[] = [];
  let cur: EventNode | undefined = sim.nodes[nodeId];
  const guard = new Set<string>();
  while (cur && !guard.has(cur.id)) {
    guard.add(cur.id);
    out.push(cur);
    cur = cur.parents[0] ? sim.nodes[cur.parents[0]] : undefined;
  }
  return out.reverse();
}

let tlCounter = 1;
const TL_LABELS = ["B", "C", "D", "E", "F", "G"];

// WHAT IF / FORK — branch a new timeline where one decision went differently.
export function forkTimeline(sim: Simulation, nodeId: string, alteration: string): { timelineId: string; nodeId: string } | null {
  const target = sim.nodes[nodeId];
  if (!target) return null;
  const domain = domainOf(sim);
  const tlId = TL_LABELS[Math.min(tlCounter - 1, TL_LABELS.length - 1)] + (tlCounter > TL_LABELS.length ? tlCounter : "");
  const hue = (BASE_HUE + tlCounter * 61) % 360;
  tlCounter += 1;

  const parentId = target.parents[0] ?? sim.rootId;
  const parent = sim.nodes[parentId];

  const tr = sim.locale === "tr";
  const tl: Timeline = {
    id: tlId, label: `${tr ? "Zaman Çizgisi" : "Timeline"} ${tlId}`, hue, rootId: "",
    createdFrom: { nodeId: target.id, original: target.title, alteration },
  };
  sim.timelines[tlId] = tl;

  const altId = makeId(tlId);
  const rng = nodeRng(sim, altId);
  const alt: EventNode = {
    id: altId,
    title: alteration.trim() || (tr ? `Onun yerine: "${target.title}" değil` : `Instead: not "${target.title}"`),
    description: "",
    type: "decision",
    timeframe: "",
    timeOrder: target.depth,
    weight: Math.max(0.3, target.weight * range(rng, 0.8, 1.05)),
    confidence: Math.max(0.4, target.confidence),
    influence: "high",
    domain: domain.id,
    parents: [parentId],
    children: [],
    depth: target.depth,
    timelineId: tlId,
    expandable: true,
    src: { kind: "fork", forkTargetId: target.id, tf: tfRef(target.depth, rng) },
  };
  applyNodeText(alt, sim);
  sim.nodes[altId] = alt;
  sim.order.push(altId);
  tl.rootId = altId;
  if (parent) parent.children.push(altId);

  // Grow the alternate future a few layers deep.
  growToDepth(sim, altId, Math.min(target.depth + 2, domain.stages.length), domain);
  return { timelineId: tlId, nodeId: altId };
}

// SIMULATE 1,000 FUTURES — cheap statistical field, not 1,000 DOM nodes.
// Random-walks the domain's stage templates to synthesize endpoints.
export function simulateFutures(sim: Simulation, count: number): FutureSample[] {
  const domain = domainOf(sim);
  const baseHue = sim.timelines.A?.hue ?? BASE_HUE;
  const samples: FutureSample[] = [];
  const rng = makeRng(sim.seed ^ 0x9e3779b9);

  for (let i = 0; i < count; i++) {
    let weight = 1;
    let valenceSum = 0;
    let steps = 0;
    let lastTitle = "";
    const abandoned = rng() < 0.18; // some futures fizzle early
    const stopStage = abandoned ? 1 + Math.floor(rng() * 2) : domain.stages.length;
    for (let s = 0; s < stopStage; s++) {
      const stage = domain.stages[s];
      const tpl = pickWeighted(rng, stage.templates, (t) => t.weight);
      weight *= 0.55 + tpl.weight * 0.45;
      valenceSum += tpl.valence;
      lastTitle = resolve(tpl.title, sim.locale);
      steps++;
    }
    if (abandoned) {
      const tpl = pickWeighted(rng, domain.abandon, (t) => t.weight);
      lastTitle = resolve(tpl.title, sim.locale);
      valenceSum += tpl.valence * 2;
      steps++;
    }
    const valence = steps ? valenceSum / steps : 0;
    const hue = (baseHue + valence * 40 + (rng() - 0.5) * 30 + 360) % 360;
    samples.push({
      title: fillPlaceholders(lastTitle, sim.subject, pickCity(sim.seed)),
      weight: Math.max(0.02, weight),
      hue,
      valence,
    });
  }
  return samples;
}

// REWIND helper — collect the node ids that would disappear when returning to
// `targetDepth`, deepest first, so the UI can animate them away in reverse.
export function nodesDeeperThan(sim: Simulation, targetDepth: number): string[] {
  return sim.order
    .filter((id) => sim.nodes[id].depth > targetDepth)
    .sort((a, b) => sim.nodes[b].depth - sim.nodes[a].depth);
}

export function removeNode(sim: Simulation, id: string) {
  const node = sim.nodes[id];
  if (!node) return;
  for (const pid of node.parents) {
    const p = sim.nodes[pid];
    if (p) p.children = p.children.filter((c) => c !== id);
  }
  delete sim.nodes[id];
  sim.order = sim.order.filter((x) => x !== id);
}
