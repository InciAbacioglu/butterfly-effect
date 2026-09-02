import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Simulation } from "../sim/types";
import { renderStoryCard } from "../graph/storyCard";
import { buildShareUrl } from "../sim/share";
import { useLocale } from "../i18n/context";

interface Props { sim: Simulation; currentId: string; onClose: () => void; }

export default function ShareCard({ sim, currentId, onClose }: Props) {
  const { t } = useLocale();
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const shareUrl = buildShareUrl(sim.decision, sim.seed, sim.locale);
  const host = typeof window !== "undefined"
    ? window.location.host.replace(/^www\./, "") || "butterfly-effect"
    : "butterfly-effect";

  useEffect(() => {
    let alive = true;
    const render = () => {
      const canvas = renderStoryCard(sim, currentId, {
        brand: t.brand,
        beganWith: t.card.beganWith,
        landsAt: t.card.landsAt,
        theEnd: t.story.theEnd,
        tagline: t.landing.subtitle,
        url: host,
      });
      if (!alive) return;
      canvasRef.current = canvas;
      setDataUrl(canvas.toDataURL("image/png"));
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
    else render();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, sim.locale]);

  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const slug = (sim.decision.text || "story").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40);
      a.download = `butterfly-effect-${slug}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  const copy = () => {
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <motion.div
        className="card-modal"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97 }}
        transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <button className="np-close" onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 14, right: 14 }}>✕</button>
        <div className="card-kicker">{t.card.heading}</div>
        <div className="card-preview">
          {dataUrl
            ? <img src={dataUrl} alt="Story card" />
            : <div className="card-loading">…</div>}
        </div>
        <div className="card-actions">
          <button className="btn-primary" onClick={download}>{t.card.download}</button>
          <button className="np-btn" style={{ width: "auto" }} onClick={copy}>
            {copied ? "✓" : t.card.copyLink}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
