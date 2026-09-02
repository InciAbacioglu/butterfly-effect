import { motion } from "framer-motion";
import type { Timeline } from "../sim/types";
import {
  IconField, IconRecenter, IconReset, IconRewind, IconShare,
  IconSoundOff, IconSoundOn, IconTarget, IconReflect,
} from "./icons";
import { useLocale } from "../i18n/context";
import LangToggle from "./LangToggle";

interface Props {
  timelines: Timeline[];
  focusTimeline: string | null;
  onToggleTimeline: (id: string) => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onShare: () => void;
  onReset: () => void;
  onRecenter: () => void;
  onRewind: () => void;
  canRewind: boolean;
  onSimulateFutures: () => void;
  futuresActive: boolean;
  onWhereAmI: () => void;
  onReflect: () => void;
}

export default function Hud(p: Props) {
  const { t } = useLocale();
  return (
    <>
      <motion.div className="hud-top"
        initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.8 }}>
        <div className="brand">
          <img className="brand-mark" src="/favicon.svg" alt="" />
          <span className="brand-name">{t.brand}</span>
        </div>
        <div className="hud-tools">
          <LangToggle compact />
          <button className={"tool" + (p.soundOn ? " active" : "")} onClick={p.onToggleSound}>
            {p.soundOn ? <IconSoundOn /> : <IconSoundOff />}<span className="tool-label">{p.soundOn ? t.hud.sound : t.hud.muted}</span>
          </button>
          <button className="tool" onClick={p.onShare}><IconShare /><span className="tool-label">{t.hud.share}</span></button>
          <button className="tool" onClick={p.onReset}><IconReset /><span className="tool-label">{t.hud.neu}</span></button>
        </div>
      </motion.div>

      <motion.div className="hud-bottom"
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}>
        {p.timelines.length > 1 ? (
          <div className="legend">
            {p.timelines.map((tl) => (
              <div
                key={tl.id}
                className={"legend-item" + (p.focusTimeline && p.focusTimeline !== tl.id ? " dimmed" : "")}
                onClick={() => p.onToggleTimeline(tl.id)}
                title={tl.createdFrom ? `${tl.createdFrom.alteration}` : t.hud.original}
              >
                <span className="legend-swatch" style={{ background: `hsl(${tl.hue},85%,65%)` }} />
                {tl.label}{tl.createdFrom ? ` · ${trim(tl.createdFrom.alteration)}` : ` · ${t.hud.original}`}
              </div>
            ))}
          </div>
        ) : <div className="hint">{t.hud.panHint}</div>}

        <div className="dock">
          <button onClick={p.onRewind} disabled={!p.canRewind} style={{ opacity: p.canRewind ? 1 : 0.4 }}>
            <IconRewind /> {t.hud.rewind}
          </button>
          <button onClick={p.onWhereAmI}><IconTarget /> {t.hud.youAreHere}</button>
          <div className="sep" />
          <button className={futuresClass(p.futuresActive)} onClick={p.onSimulateFutures}>
            <IconField /> {p.futuresActive ? t.hud.collapse : t.hud.futures}
          </button>
          <button onClick={p.onRecenter}><IconRecenter /> {t.hud.fit}</button>
          <div className="sep" />
          <button onClick={p.onReflect}><IconReflect /> {t.hud.reflect}</button>
        </div>
      </motion.div>
    </>
  );
}

function futuresClass(active: boolean) { return active ? "hot" : ""; }
function trim(s: string) { return s.length > 22 ? s.slice(0, 21) + "…" : s; }
