import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Simulation } from "../sim/types";
import { pathTo } from "../sim/engine";
import { useLocale } from "../i18n/context";
import { IconArrow, IconRewind, IconWhatIf, IconReset, IconShare } from "./icons";
import StoryText from "./StoryText";
import ShareCard from "./ShareCard";

interface Props {
  sim: Simulation;
  currentId: string;
  onChoose: (id: string) => void;
  onJump: (id: string) => void;
  onBack: () => void;
  onWhatIf: () => void;
  onReset: () => void;
  collapsed: boolean;
  onToggle: () => void;
}

const isEnding = (n: { expandable: boolean; type: string }) => !n.expandable && n.type === "outcome";

export default function StoryPanel(p: Props) {
  const { t } = useLocale();
  const { sim, currentId } = p;
  const current = sim.nodes[currentId];
  const [reading, setReading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const path = current ? pathTo(sim, currentId) : [];
  const hue = current ? sim.timelines[current.timelineId]?.hue ?? 152 : 152;
  const accent = `hsl(${hue}, 85%, 68%)`;
  const choices = current ? current.children.map((id) => sim.nodes[id]).filter(Boolean) : [];
  const atEnd = !!current && isEnding(current);
  const scrollRef = useRef<HTMLDivElement>(null);
  const firstSentence = (s: string) => {
    const m = s.match(/^[^.!?]*[.!?]/);
    return m ? m[0] : s;
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [currentId]);

  // Keyboard: 1–9 pick a choice, Backspace steps back, R reads, S shares, Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (reading || sharing) { if (e.key === "Escape") { setReading(false); setSharing(false); } return; }
      if (e.key >= "1" && e.key <= "9") {
        const i = +e.key - 1;
        if (!atEnd && choices[i]) { e.preventDefault(); p.onChoose(choices[i].id); }
      } else if (e.key === "Backspace") {
        if (path.length >= 2) { e.preventDefault(); p.onBack(); }
      } else if (e.key.toLowerCase() === "r") { setReading(true); }
      else if (e.key.toLowerCase() === "s") { setSharing(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, reading, sharing, atEnd]);

  if (!current) return null;

  if (p.collapsed) {
    return (
      <button className="story-tab" onClick={p.onToggle} style={{ borderColor: `hsla(${hue},70%,60%,0.4)` }}>
        <span style={{ color: accent }}>❧</span> {t.story.expand}
      </button>
    );
  }

  return (
    <>
      <motion.aside
        className={"story-panel" + (atEnd ? " ended" : "")}
        initial={{ x: -40, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 32 }}
      >
        <div className="story-head">
          <span className="story-kicker" style={{ color: accent }}>{t.story.title}</span>
          <div className="story-head-tools">
            <button className="story-collapse" onClick={() => setSharing(true)} title={t.card.button}>⤴</button>
            <button className="story-collapse" onClick={() => setReading(true)} title={t.story.readStory}>❧</button>
            <button className="story-collapse" onClick={p.onToggle} title={t.story.collapse}>‹</button>
          </div>
        </div>

        <div className="story-scroll" ref={scrollRef}>
          {path.map((n, i) => {
            const isNow = i === path.length - 1;
            const nh = sim.timelines[n.timelineId]?.hue ?? 152;
            const end = isEnding(n);
            return (
              <div
                key={n.id}
                className={"story-step" + (isNow ? " now" : "") + (end ? " ending" : "")}
                onClick={() => !isNow && p.onJump(n.id)}
                role={isNow ? undefined : "button"}
              >
                <div className="step-rail">
                  <span className="step-dot" style={{ background: `hsl(${nh},85%,66%)` }} />
                  {i < path.length - 1 && <span className="step-line" />}
                </div>
                <div className="step-body">
                  <div className="step-time">{i === 0 ? t.story.origin : end ? t.story.theEnd : n.timeframe}</div>
                  <div className="step-title">{n.title}</div>
                  <div className={"step-desc" + (isNow ? "" : " past")}>
                    {isNow ? n.description : firstSentence(n.description)}
                  </div>
                  {isNow && n.type !== "root" && !end && (
                    <div className="step-metrics">
                      <span className="chip-m"><b>{Math.round(n.weight * 100)}%</b> {t.panel.weight}</span>
                      <span className="chip-m"><b>{Math.round(n.confidence * 100)}%</b> {t.panel.certainty}</span>
                      <span className="chip-m">{t.panel.influences[n.influence]} {t.panel.influence.toLowerCase()}</span>
                    </div>
                  )}
                  {isNow && n.assumption && <div className="step-assume">{n.assumption}</div>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="story-next">
          {atEnd ? (
            <>
              <div className="end-hint">{t.story.endHint}</div>
              <div className="end-ctas">
                <button className="read-cta" onClick={() => setReading(true)} style={{ borderColor: `hsla(${hue},70%,60%,0.5)` }}>
                  ❧ {t.story.readStory}
                </button>
                <button className="read-cta" onClick={() => setSharing(true)} style={{ borderColor: `hsla(${hue},70%,60%,0.5)` }}>
                  <IconShare /> {t.card.button}
                </button>
              </div>
              <div className="story-actions">
                <button className="story-mini" onClick={p.onReset}><IconReset /> {t.story.restart}</button>
                <button className="story-mini" onClick={p.onWhatIf}><IconWhatIf /> {t.story.whatIf}</button>
                <button className="story-mini" onClick={p.onBack} disabled={path.length < 2}><IconRewind /> {t.story.back}</button>
              </div>
            </>
          ) : (
            <>
              <div className="next-label">{choices.length ? t.story.next : t.story.startHint}</div>
              <div className="choices">
                {choices.map((c, i) => {
                  const ch = sim.timelines[c.timelineId]?.hue ?? 152;
                  const end = isEnding(c);
                  return (
                    <button key={c.id} className={"choice" + (end ? " ending" : "")} onClick={() => p.onChoose(c.id)}
                      style={{ ["--ch" as string]: `${ch}` }}>
                      {i < 9 && <span className="choice-key">{i + 1}</span>}
                      {end && <span className="choice-end-tag">✦ {t.story.endingTag}</span>}
                      <span className="choice-title">{c.title}</span>
                      <span className="choice-desc">{firstSentence(c.description)}</span>
                      {!end && <span className="choice-meta">{Math.round(c.weight * 100)}% · {c.timeframe}</span>}
                      <IconArrow className="choice-arrow" />
                    </button>
                  );
                })}
              </div>
              <div className="story-actions">
                <button className="story-mini" onClick={p.onBack} disabled={path.length < 2}>
                  <IconRewind /> {t.story.back}
                </button>
                <button className="story-mini" onClick={() => setReading(true)}>❧ {t.story.readStory}</button>
                <button className="story-mini" onClick={p.onWhatIf}>
                  <IconWhatIf /> {t.story.whatIf}
                </button>
              </div>
            </>
          )}
        </div>
      </motion.aside>

      <AnimatePresence>
        {reading && <StoryText sim={sim} currentId={currentId} onClose={() => setReading(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {sharing && <ShareCard sim={sim} currentId={currentId} onClose={() => setSharing(false)} />}
      </AnimatePresence>
    </>
  );
}
