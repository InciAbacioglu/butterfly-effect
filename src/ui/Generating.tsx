import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocale } from "../i18n/context";

interface Props { onDone: () => void; }

export default function Generating({ onDone }: Props) {
  const { t } = useLocale();
  const LINES = t.generating.lines;
  const [i, setI] = useState(0);

  useEffect(() => {
    const timers: number[] = [];
    timers.push(window.setTimeout(() => setI(1), 1500));
    timers.push(window.setTimeout(() => setI(2), 3100));
    timers.push(window.setTimeout(onDone, 4900));
    return () => timers.forEach(clearTimeout);
  }, [onDone]);

  return (
    <div className="app">
      <div className="starfield" />
      <div className="layer">
        <div style={{ position: "relative", height: 60 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={i}
              className="gen-line"
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -14, filter: "blur(6px)" }}
              transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {LINES[i]}
            </motion.div>
          </AnimatePresence>
        </div>
        <motion.div
          className="gen-sub"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        >
          {t.generating.sub}
        </motion.div>
      </div>
    </div>
  );
}
