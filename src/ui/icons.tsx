// Minimal inline stroke icons — no icon library, keeps the aesthetic controlled.
type P = { className?: string };
const base = {
  width: 20, height: 20, viewBox: "0 0 24 24", fill: "none",
  stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const IconWhatIf = (p: P) => (
  <svg {...base} className={p.className}><path d="M12 3v6M12 15v6M3 12h6M15 12h6" /><circle cx="12" cy="12" r="2.4" /></svg>
);
export const IconFork = (p: P) => (
  <svg {...base} className={p.className}><circle cx="6" cy="5" r="2" /><circle cx="18" cy="5" r="2" /><circle cx="12" cy="19" r="2" /><path d="M6 7v3a4 4 0 0 0 4 4h.5M18 7v3a4 4 0 0 1-4 4h-.5M12 15v2" /></svg>
);
export const IconRewind = (p: P) => (
  <svg {...base} className={p.className}><path d="M11 19 4 12l7-7M20 19l-7-7 7-7" /></svg>
);
export const IconField = (p: P) => (
  <svg {...base} className={p.className}><circle cx="5" cy="6" r="1.3" /><circle cx="12" cy="5" r="1.3" /><circle cx="19" cy="7" r="1.3" /><circle cx="6" cy="13" r="1.3" /><circle cx="14" cy="12" r="1.3" /><circle cx="20" cy="14" r="1.3" /><circle cx="9" cy="19" r="1.3" /><circle cx="17" cy="19" r="1.3" /></svg>
);
export const IconTarget = (p: P) => (
  <svg {...base} className={p.className}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
);
export const IconRecenter = (p: P) => (
  <svg {...base} className={p.className}><path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" /></svg>
);
export const IconReset = (p: P) => (
  <svg {...base} className={p.className}><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
);
export const IconShare = (p: P) => (
  <svg {...base} className={p.className}><circle cx="6" cy="12" r="2.4" /><circle cx="18" cy="6" r="2.4" /><circle cx="18" cy="18" r="2.4" /><path d="M8.2 10.9 15.8 7M8.2 13.1l7.6 3.9" /></svg>
);
export const IconSoundOn = (p: P) => (
  <svg {...base} className={p.className}><path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="M16 9a3 3 0 0 1 0 6M18.5 7a6 6 0 0 1 0 10" /></svg>
);
export const IconSoundOff = (p: P) => (
  <svg {...base} className={p.className}><path d="M11 5 6 9H3v6h3l5 4V5z" /><path d="m22 9-5 5M17 9l5 5" /></svg>
);
export const IconReflect = (p: P) => (
  <svg {...base} className={p.className}><circle cx="12" cy="12" r="9" /><path d="M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18" /></svg>
);
export const IconArrow = (p: P) => (
  <svg {...base} className={p.className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
