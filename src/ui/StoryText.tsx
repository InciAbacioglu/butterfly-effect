import { motion } from "framer-motion";
import type { Simulation } from "../sim/types";
import { pathTo } from "../sim/engine";
import { useLocale } from "../i18n/context";

interface Props { sim: Simulation; currentId: string; onClose: () => void; }

// The whole current path, rendered as one flowing, book-like read.
export default function StoryText({ sim, currentId, onClose }: Props) {
  const { t } = useLocale();
  const path = pathTo(sim, currentId);
  const root = path[0];
  const rest = path.slice(1);
  const last = path[path.length - 1];
  const ended = last && !last.expandable && last.type === "outcome";
  const hue = root ? sim.timelines[root.timelineId]?.hue ?? 152 : 152;

  return (
    <div className="reader-backdrop" onClick={onClose}>
      <motion.div
        className="reader"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <button className="reader-close" onClick={onClose} aria-label="Close">✕</button>
        <div className="reader-kicker" style={{ color: `hsl(${hue},80%,72%)` }}>{t.story.title}</div>
        <h1 className="reader-title">{root?.title}</h1>
        <p className="reader-lead">{root?.description}</p>

        <div className="reader-body">
          {rest.map((n) => {
            const isEnd = !n.expandable && n.type === "outcome";
            return (
              <p key={n.id} className={"reader-para" + (isEnd ? " end" : "")}>
                <span className="reader-tf">{n.timeframe}</span>
                {n.description}
              </p>
            );
          })}
        </div>

        {ended && <div className="reader-end" style={{ color: `hsl(${hue},80%,72%)` }}>{t.story.theEnd}</div>}
      </motion.div>
    </div>
  );
}
