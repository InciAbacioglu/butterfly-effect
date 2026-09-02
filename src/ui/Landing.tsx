import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import LandingButterfly from "./LandingButterfly";
import LangToggle from "./LangToggle";
import { useLocale } from "../i18n/context";
import type { StoryRecord } from "../sim/history";

interface Props {
  onBegin: () => void;
  stories?: StoryRecord[];
  onOpenStory?: (rec: StoryRecord) => void;
  onClearStories?: () => void;
}

export default function Landing({ onBegin, stories = [], onOpenStory, onClearStories }: Props) {
  const { t } = useLocale();
  const [converge, setConverge] = useState(false);

  const begin = () => {
    if (converge) return;
    setConverge(true);
    // Let the butterfly fly to centre before handing off.
    setTimeout(onBegin, 1400);
  };

  return (
    <div className="app">
      <div className="starfield" />
      <LandingButterfly converge={converge} />
      {!converge && <div className="landing-lang"><LangToggle /></div>}
      <div className="layer">
        <AnimatePresence>
          {!converge && (
            <motion.div
              className="landing-content"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20, filter: "blur(8px)" }}
              transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}
            >
              <motion.div
                className="eyebrow"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 1.2 }}
              >
                {t.landing.eyebrow}
              </motion.div>
              <motion.h1
                className="title-xl"
                initial={{ opacity: 0, letterSpacing: "0.2em" }}
                animate={{ opacity: 1, letterSpacing: "0.02em" }}
                transition={{ delay: 0.2, duration: 1.6, ease: [0.2, 0.7, 0.2, 1] }}
              >
                {t.landing.titleLine1}<br />{t.landing.titleLine2}
              </motion.h1>
              <motion.p
                className="subtitle"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9, duration: 1.4 }}
              >
                {t.landing.subtitle}
              </motion.p>
              <motion.button
                className="cta"
                onClick={begin}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.4, duration: 1 }}
              >
                {t.landing.begin}
              </motion.button>

              {stories.length > 0 && onOpenStory && (
                <motion.div className="gallery"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9, duration: 1 }}>
                  <div className="gallery-label">
                    <span>{t.landing.past} · {stories.length}</span>
                    {onClearStories && <button className="gallery-clear" onClick={onClearStories} title="Clear">✕</button>}
                  </div>
                  <div className="gallery-list">
                    {stories.slice(0, 5).map((s) => (
                      <button key={s.id} className="gallery-item" onClick={() => onOpenStory(s)}>
                        <span className="gi-from">{s.input.text}</span>
                        <span className="gi-arrow">→</span>
                        <span className="gi-end">{s.endingTitle}</span>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
