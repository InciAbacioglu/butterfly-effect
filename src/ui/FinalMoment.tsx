import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LandingButterfly from "./LandingButterfly";
import { useLocale } from "../i18n/context";
import { pathTo } from "../sim/engine";
import type { Simulation } from "../sim/types";

interface Props { sim: Simulation | null; currentId: string | null; onAgain: () => void; }

const strip = (s: string) => s.replace(/\s*[.!?…]+\s*$/, "").trim();

// Build a reflection that speaks to *this* run: the decision you made, how far it
// carried you, and one first step you didn't take. Falls back to the generic
// beats when there isn't a real path yet.
function buildBeats(sim: Simulation | null, currentId: string | null, r: {
  opening: string; arrived: string; notTaken: string; close: string;
}, generic: string[]): string[] {
  if (!sim || !currentId) return generic;
  const path = pathTo(sim, currentId);
  const n = path.length - 1;
  if (n < 1) return generic;

  const decision = strip(sim.decision.text || path[0]?.title || "");
  const ending = strip(sim.nodes[currentId]?.title || "");
  const out: string[] = [];

  if (decision) out.push(r.opening.replace("{decision}", decision));
  if (ending) out.push(r.arrived.replace("{n}", String(n)).replace("{ending}", ending));

  // The road not taken: a sibling of your very first choice.
  const root = sim.nodes[sim.rootId];
  const takenFirst = path[1]?.id;
  const altId = root?.children.find((c) => c !== takenFirst && !!sim.nodes[c]);
  if (altId) out.push(r.notTaken.replace("{alt}", strip(sim.nodes[altId].title)));

  out.push(r.close);
  return out.length >= 2 ? out : generic;
}

export default function FinalMoment({ sim, currentId, onAgain }: Props) {
  const { t } = useLocale();
  const beats = useMemo(
    () => buildBeats(sim, currentId, t.final.reflect, t.final.beats),
    [sim, currentId, t],
  );

  const [i, setI] = useState(-1);
  const [showButterfly, setShowButterfly] = useState(false);
  const [showAgain, setShowAgain] = useState(false);

  useEffect(() => {
    const per = 2700;
    const timers: number[] = [];
    beats.forEach((_, idx) => timers.push(window.setTimeout(() => setI(idx), 700 + idx * per)));
    const lastAt = 700 + (beats.length - 1) * per;
    timers.push(window.setTimeout(() => setShowButterfly(true), Math.max(lastAt - 700, 800)));
    timers.push(window.setTimeout(() => setShowAgain(true), lastAt + 2400));
    return () => timers.forEach(clearTimeout);
  }, [beats]);

  return (
    <div className="final">
      {showButterfly && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 2 }} style={{ position: "absolute", inset: 0 }}>
          <LandingButterfly converge={false} />
        </motion.div>
      )}
      <div style={{ position: "relative", zIndex: 2, minHeight: 120, display: "flex", alignItems: "center" }}>
        <AnimatePresence mode="wait">
          {i >= 0 && (
            <motion.div
              key={i}
              className="final-line"
              initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -18, filter: "blur(10px)" }}
              transition={{ duration: 1.3, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {beats[i]}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {showAgain && (
          <motion.button
            className="cta"
            style={{ position: "relative", zIndex: 3 }}
            onClick={onAgain}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.2 }}
          >
            {t.final.again}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
