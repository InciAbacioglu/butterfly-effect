import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { DecisionInput, EventNode, FutureSample, Simulation } from "./sim/types";
import {
  ensureChildren, forkTimeline, generateSimulation, pathTo, retranslate, setCurrent, simulateFutures,
} from "./sim/engine";
import { buildShareUrl, readShareFromUrl } from "./sim/share";
import { clearStories, loadStories, saveStory, storyId, type StoryRecord } from "./sim/history";
import { setSoundEnabled, sfx } from "./audio/sound";
import GraphCanvas from "./graph/GraphCanvas";
import Landing from "./ui/Landing";
import DecisionForm from "./ui/DecisionForm";
import Generating from "./ui/Generating";
import StoryPanel from "./ui/StoryPanel";
import WhatIfDialog from "./ui/WhatIfDialog";
import Hud from "./ui/Hud";
import FinalMoment from "./ui/FinalMoment";
import { useLocale } from "./i18n/context";

type Phase = "landing" | "form" | "generating" | "graph" | "final";
const INF = 999;

export default function App() {
  const { t, locale, setLocale } = useLocale();
  const [phase, setPhase] = useState<Phase>("landing");
  const [sim, setSim] = useState<Simulation | null>(null);
  const [futures, setFutures] = useState<FutureSample[] | null>(null);
  const [futurePicks, setFuturePicks] = useState<{ title: string; weight: number; hue: number }[] | null>(null);
  const [focusTimeline, setFocusTimeline] = useState<string | null>(null);
  const [whatIfNode, setWhatIfNode] = useState<EventNode | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [storyCollapsed, setStoryCollapsed] = useState(false);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [focusSignal, setFocusSignal] = useState(0);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [pulseSignal, setPulseSignal] = useState(0);
  const [pulseNodeId, setPulseNodeId] = useState<string | null>(null);
  const [pulseStrength, setPulseStrength] = useState(1);
  const [stories, setStories] = useState<StoryRecord[]>(() => loadStories());
  const savedEndRef = useRef<string | null>(null);
  const toastTimer = useRef<number>(0);

  // Deep-link: a shared universe skips the landing and rebuilds deterministically.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    const shared = readShareFromUrl();
    if (shared && shared.text) {
      setLocale(shared.locale);
      const s = generateSimulation(
        { text: shared.text, when: shared.when, importance: shared.importance },
        shared.seed || undefined,
        shared.locale,
      );
      setSim(s);
      setPhase("graph");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentId = useMemo(
    () => (sim ? sim.order.find((id) => sim.nodes[id]?.current) ?? sim.rootId : null),
    [sim],
  );
  const flyTo = currentId;

  // When a story reaches an ending, remember it (main timeline only, so it can
  // be replayed exactly) for the "past universes" gallery.
  useEffect(() => {
    if (!sim || !currentId) return;
    const node = sim.nodes[currentId];
    if (!node || node.expandable || node.type !== "outcome") return;
    const path = pathTo(sim, currentId);
    if (!path.every((n) => n.timelineId === "A")) return; // forked — skip
    const choices = path.slice(1).map((n, i) => path[i].children.indexOf(n.id));
    if (choices.includes(-1)) return;
    const id = storyId(sim.seed, choices);
    if (savedEndRef.current === id) return;
    savedEndRef.current = id;
    setStories(saveStory({
      id, input: sim.decision, seed: sim.seed, locale: sim.locale,
      endingTitle: node.title, choices, when: Date.now(),
    }));
  }, [currentId, sim]);

  // Keep a ref to the live simulation so engine mutations happen exactly once,
  // OUTSIDE the state updater (React may invoke updaters more than once).
  const simRef = useRef<Simulation | null>(null);
  useEffect(() => { simRef.current = sim; }, [sim]);

  // Switching language re-translates the entire live story in place — the path,
  // forks and current position are all preserved.
  useEffect(() => {
    const s = simRef.current;
    if (s && s.locale !== locale) {
      retranslate(s, locale);
      simRef.current = { ...s };
      setSim(simRef.current);
    }
  }, [locale]);

  const applyEngine = useCallback((fn: (s: Simulation) => void) => {
    const s = simRef.current;
    if (!s) return;
    fn(s);
    simRef.current = { ...s };
    setSim(simRef.current);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2200);
  };

  const recenter = () => setRecenterSignal((n) => n + 1);
  const focusOn = (id: string | null) => {
    setFocusNodeId(id);
    setFocusSignal((n) => n + 1);
  };
  const pulse = (id: string | null, strength = 1) => {
    setPulseNodeId(id);
    setPulseStrength(strength);
    setPulseSignal((n) => n + 1);
  };

  // ---- flow ----------------------------------------------------------------
  const handleBegin = () => setPhase("form");

  // Revisit a saved story — regenerate its universe and replay its exact path.
  const openStory = (rec: StoryRecord) => {
    setLocale(rec.locale);
    const s = generateSimulation(rec.input, rec.seed, rec.locale);
    let curId = s.rootId;
    for (const idx of rec.choices) {
      ensureChildren(s, curId);
      const childId = s.nodes[curId].children[idx];
      if (childId == null) break;
      setCurrent(s, childId);
      curId = childId;
    }
    simRef.current = s;
    setSim(s);
    setFutures(null);
    setFuturePicks(null);
    setFocusTimeline(null);
    setStoryCollapsed(false);
    savedEndRef.current = rec.id;
    window.history.replaceState(null, "", buildShareUrl(rec.input, rec.seed, rec.locale));
    setPhase("graph");
    setTimeout(() => focusOn(curId), 220);
  };

  const handleSubmit = (input: DecisionInput) => {
    const s = generateSimulation(input, undefined, locale);
    setSim(s);
    setFocusTimeline(null);
    setFutures(null);
    setStoryCollapsed(false);
    setPhase("generating");
    const url = buildShareUrl(input, s.seed, locale);
    window.history.replaceState(null, "", url);
    if (soundOn) sfx.swell();
  };

  const handleGenDone = () => {
    setPhase("graph");
    setTimeout(() => { const s = simRef.current; if (s) focusOn(s.rootId); }, 200);
  };

  // ---- the core loop: move the story to a node (grows its next steps) -------
  const jumpTo = (id: string | null, strength = 1) => {
    if (!id) return;
    applyEngine((s) => { setCurrent(s, id); ensureChildren(s, id); });
    if (futures) setFutures(null);
    focusOn(id);
    pulse(id, strength);
  };

  const onChoose = (id: string) => { jumpTo(id); if (soundOn) sfx.wing(); };
  const onSelectNode = (id: string | null) => { if (id) { jumpTo(id); if (soundOn) sfx.select(); } };

  const onBack = () => {
    if (!sim || !currentId) return;
    const parentId = sim.nodes[currentId]?.parents[0];
    if (!parentId) return;
    jumpTo(parentId);
    if (soundOn) sfx.rewind();
  };

  const openWhatIf = () => {
    if (sim && currentId) setWhatIfNode(sim.nodes[currentId]);
  };

  const confirmWhatIf = (alteration: string) => {
    if (!whatIfNode) return;
    const targetId = whatIfNode.id;
    let created: { nodeId: string } | null = null;
    applyEngine((s) => {
      created = forkTimeline(s, targetId, alteration);
      if (created) { setCurrent(s, (created as { nodeId: string }).nodeId); ensureChildren(s, (created as { nodeId: string }).nodeId); }
    });
    setWhatIfNode(null);
    setFocusTimeline(null);
    if (created) {
      const nid = (created as { nodeId: string }).nodeId;
      setTimeout(() => { focusOn(nid); pulse(nid, 1.9); }, 60);
    }
    if (soundOn) sfx.fork();
  };

  const onWhereAmI = () => {
    if (futures) setFutures(null);
    focusOn(currentId);
    if (soundOn) sfx.node();
  };

  const onSimulateFutures = () => {
    if (!sim) return;
    if (futures) { setFutures(null); setFuturePicks(null); return; }
    setFutures(simulateFutures(sim, 1000));
    setFuturePicks(null);
    if (soundOn) sfx.swell();
    setTimeout(recenter, 60);
  };

  const onToggleTimeline = (id: string) => {
    setFocusTimeline((cur) => (cur === id ? null : id));
    setTimeout(recenter, 200);
  };

  const onShare = () => {
    if (!sim) return;
    const url = buildShareUrl(sim.decision, sim.seed, sim.locale);
    window.history.replaceState(null, "", url);
    navigator.clipboard?.writeText(url).then(
      () => showToast(t.toast.copied),
      () => showToast(t.toast.copyManual),
    );
  };

  const onReset = () => {
    setSim(null);
    setFutures(null);
    setFocusTimeline(null);
    window.history.replaceState(null, "", window.location.pathname);
    setPhase("form");
  };

  const onToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  };

  const timelines = useMemo(() => (sim ? Object.values(sim.timelines) : []), [sim]);

  // ---- render --------------------------------------------------------------
  return (
    <div className="app">
      <AnimatePresence mode="wait">
        {phase === "landing" && <Landing key="landing" onBegin={handleBegin} stories={stories} onOpenStory={openStory} onClearStories={() => setStories(clearStories())} />}
        {phase === "form" && <DecisionForm key="form" onSubmit={handleSubmit} onBack={() => setPhase("landing")} />}
        {phase === "generating" && <Generating key="gen" onDone={handleGenDone} />}
      </AnimatePresence>

      {(phase === "graph" || phase === "final") && sim && (
        <>
          <div className="starfield" />
          <GraphCanvas
            sim={sim}
            selectedId={currentId}
            onSelectNode={onSelectNode}
            onFuturePick={(picks) => { setFuturePicks(picks.length ? picks : null); if (soundOn) sfx.node(); }}
            flyToId={flyTo}
            futures={futures}
            focusTimeline={focusTimeline}
            maxDepth={INF}
            recenterSignal={recenterSignal}
            focusNodeId={focusNodeId}
            focusSignal={focusSignal}
            hereLabel={t.here}
            pulseNodeId={pulseNodeId}
            pulseStrength={pulseStrength}
            pulseSignal={pulseSignal}
          />

          {futures ? (
            <>
              <motion.div className="futures-info" key="fi"
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
                <div className="big">{t.futures.count}</div>
                <p>{t.futures.body}</p>
                <p className="futures-hint">◦ {t.futures.hint}</p>
              </motion.div>
              <AnimatePresence>
                {futurePicks && (
                  <motion.div className="future-picks" key="fp"
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.35 }}>
                    <div className="fp-head">{t.futures.near}</div>
                    {futurePicks.map((p, i) => (
                      <div className="fp-row" key={i}>
                        <span className="fp-dot" style={{ background: `hsl(${p.hue},85%,66%)` }} />
                        <span className="fp-title">{p.title}</span>
                        <span className="fp-weight">{Math.round(p.weight * 100)}%</span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          ) : (
            <div className="caption">
              {t.caption.pre}<b>{t.caption.strong}</b>{t.caption.post}
            </div>
          )}

          {!futures && currentId && (
            <StoryPanel
              sim={sim}
              currentId={currentId}
              onChoose={onChoose}
              onJump={jumpTo}
              onBack={onBack}
              onWhatIf={openWhatIf}
              onReset={onReset}
              collapsed={storyCollapsed}
              onToggle={() => setStoryCollapsed((c) => !c)}
            />
          )}

          <Hud
            timelines={timelines}
            focusTimeline={focusTimeline}
            onToggleTimeline={onToggleTimeline}
            soundOn={soundOn}
            onToggleSound={onToggleSound}
            onShare={onShare}
            onReset={onReset}
            onRecenter={recenter}
            onRewind={onBack}
            canRewind={!!currentId && !!sim.nodes[currentId]?.parents.length}
            onSimulateFutures={onSimulateFutures}
            futuresActive={!!futures}
            onWhereAmI={onWhereAmI}
            onReflect={() => { setPhase("final"); if (soundOn) sfx.swell(); }}
          />

          <AnimatePresence>
            {whatIfNode && (
              <WhatIfDialog node={whatIfNode} onConfirm={confirmWhatIf} onCancel={() => setWhatIfNode(null)} />
            )}
          </AnimatePresence>

          {toast && (
            <motion.div className="toast" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {toast}
            </motion.div>
          )}
        </>
      )}

      <AnimatePresence>
        {phase === "final" && (
          <motion.div key="final" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1 }}>
            <FinalMoment sim={sim} currentId={currentId} onAgain={() => setPhase("graph")} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
