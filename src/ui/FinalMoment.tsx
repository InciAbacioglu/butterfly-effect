import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LandingButterfly from "./LandingButterfly";
import { useLocale } from "../i18n/context";

interface Props { onAgain: () => void; }

export default function FinalMoment({ onAgain }: Props) {
  const { t } = useLocale();
  const BEATS = t.final.beats;
  const [i, setI] = useState(-1);
  const [showButterfly, setShowButterfly] = useState(false);
  const [showAgain, setShowAgain] = useState(false);

  useEffect(() => {
    const t: number[] = [];
    t.push(window.setTimeout(() => setI(0), 700));
    t.push(window.setTimeout(() => setI(1), 3400));
    t.push(window.setTimeout(() => setShowButterfly(true), 5200));
    t.push(window.setTimeout(() => setI(2), 6000));
    t.push(window.setTimeout(() => setShowAgain(true), 8600));
    return () => t.forEach(clearTimeout);
  }, []);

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
              {BEATS[i]}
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
