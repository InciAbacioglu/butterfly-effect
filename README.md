# BUTTERFLY EFFECT

**What if one small decision changed everything?**

An interactive simulation of consequence. You enter one small, ordinary decision
— *"I started learning German", "I replied to that message", "I moved to another
city"* — and the app grows a living, branching universe of possible futures from
it. You explore paths, fork alternate timelines, rewind time, and watch a field
of a thousand possible futures fan out from a single choice.

It is **not** a predictor. Every outcome is framed as a *possibility* carrying a
*simulation weight* — never a real-world probability. The point is to *feel* how
tiny changes cascade, not to tell fortunes.

> Interactive art + simulation + graph theory + storytelling.

**Languages:** English and Turkish (Türkçe). The whole interface *and* the
simulated branches are fully bilingual — pick a language on the landing (it
auto-detects your browser and remembers your choice), and the shared URL carries
the language too. Every node reads on a legible pill so you can actually choose
which path to explore.

![A story unfolding from one decision](docs/story.png)

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
```

## The experience

1. **Landing** — a glowing butterfly wanders a dark field; *BEGIN* sends it to the centre.
2. **A decision** — one sentence, when it happened, how important it felt.
3. **Generation** — a cinematic transition, then a single node that branches progressively.
4. **The story** — a guided panel reads your path so far as a flowing narrative
   (origin → chapter → chapter, each a full two-sentence beat) and asks
   **"what happens next?"**. You just pick. The story is long but **finite**:
   after at least six choices an *ending* can appear as one of the options —
   more likely the deeper you go, and inevitable by the tenth. Endings are drawn
   from a wide, varied pool, so where a story lands rarely feels the same twice.
   Any point can be re-read as flowing prose via **Read as a story**.
5. **The graph** — the same story drawn as a living canvas constellation (time
   flows left→right; node size = influence, opacity = certainty; the path you've
   actually travelled glows brighter). Click any node to jump the story there;
   the butterfly flies to follow you, and every choice sends a **wingbeat
   shockwave** rippling out from the node — a small flap, and the system shifts.
   - **What if?** branches a whole new coloured timeline that coexists with the original.
   - **Back** flies the butterfly to the previous chapter.
   - **1,000 futures** renders a statistical field of sampled trajectories.
   - **Reflect** ends on a quiet, emotional beat.
6. **Emotional arc** — the tone of the path you take accumulates, and the ending
   is chosen to match it: a bright journey earns a brighter finale, a hard one a
   rougher one, so where a story lands feels *earned*.
7. **Share** — at the end (or any time) generate a downloadable **story card**
   summarising the origin → ending, or copy a deep-link that reproduces the run.
8. **Language** — switch EN ⇄ TR at any point; the whole live story
   re-translates in place, path and position preserved.
9. **Keyboard & motion** — pick choices with number keys, Backspace to step back,
   R to read, S to share; honours `prefers-reduced-motion`.
10. **Reproducible links** — the whole universe is encoded in the URL and rebuilds deterministically.

## Architecture

The simulation engine is fully decoupled from the UI. The world is a graph of
`EventNode`s; the visualization only ever renders that graph.

```
src/
  sim/                 # pure logic — no UI, no DOM
    types.ts           # EventNode, Timeline, Simulation
    rng.ts             # seeded deterministic RNG (shareable universes)
    knowledge.ts       # domain detection + staged causal templates
    engine.ts          # generate / grow (endless) / fork / path / simulate-1000
    share.ts           # encode/decode a universe to a URL hash
  graph/               # rendering
    layout.ts          # tidy left→right tree layout
    scene.ts           # imperative Canvas 2D renderer (camera, reveal, hit-test, field)
    butterfly.ts       # particle butterfly with flapping wings + trail
    GraphCanvas.tsx    # thin React wrapper around the scene
  ui/                  # React + Framer Motion screens & panels
  i18n/                # ui.ts (interface copy, en/tr) + context.tsx (LocaleProvider)
  audio/sound.ts       # optional Web Audio ambient + cues (OFF by default)
```

**Localization.** Interface copy lives in `i18n/ui.ts`; simulation content is
bilingual at the source — every template in `knowledge.ts` is an `{ en, tr }`
pair, resolved to the chosen locale at generation time. Turkish subject
extraction maps language names ("German" ↔ "Almanca") and city placeholders are
phrased to sidestep vowel-harmony suffixes, so branches stay grammatical.

**Determinism.** Every node derives its randomness from `seed ⊕ hash(nodeId)`, so
the same decision + seed always reproduces the same universe — which is what makes
a shared link reproduce exactly what the sender saw.

**Causal coherence.** `knowledge.ts` models each domain (language, tech, career,
relocation, connection, health, creative, + a generic fallback) as *ordered
stages*. A node draws its children from the **next** stage's pool, so chains read
as cause → effect → effect (learn → practise → understand → join a community →
meet people → travel) rather than random noise.
When a domain's five-stage arc is exhausted, generation flows into a shared
`CONTINUATION` pool of "life goes on" chapters, and from depth six onward an
`ENDINGS` pool can conclude the story — its probability rising with depth and
forced by depth ten, so every path is long but finite. Each chapter's
description is enriched with a contextual second sentence (`narrativeDetail`)
chosen from the node's own shape, so the prose has texture without being written
per-template.

**Performance.** The graph is a single `<canvas>` with a hand-written camera,
progressive-reveal animation, curved edges with travelling light, and a butterfly
particle system. "1,000 futures" is a sampled statistical field — not 1,000 DOM
nodes — so it stays smooth.

## Plugging in real AI (optional)

The engine already produces coherent structure offline with zero dependencies.
To use an LLM instead, replace the template walk in `sim/engine.ts` with a call
that returns the same `EventNode` shape. The natural seam:

```ts
// Turn free text into structure, then feed the same graph builder:
const structured = await ai.extract(input.text);
//   { event, motivation, domain, possible_effects[] }
// Ask the model for children constrained to plausible causal next-steps,
// mapping each returned item onto EventNode { title, timeframe, weight, ... }.
```

Keep the contract: outcomes are *possibilities* with *simulation weights*, and
branches must stay causally connected to their parent. The UI needs no changes —
it renders whatever graph the engine hands it.

## Tech

Vite · React · TypeScript · Framer Motion · Canvas 2D · Web Audio. No backend —
the simulation runs entirely in the browser, so any static host can serve it.
