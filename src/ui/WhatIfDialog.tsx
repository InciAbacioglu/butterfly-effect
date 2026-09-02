import { useState } from "react";
import { motion } from "framer-motion";
import type { EventNode } from "../sim/types";
import { useLocale } from "../i18n/context";

interface Props {
  node: EventNode;
  onConfirm: (alteration: string) => void;
  onCancel: () => void;
}

export default function WhatIfDialog({ node, onConfirm, onCancel }: Props) {
  const { t, locale } = useLocale();
  const [alt, setAlt] = useState("");
  const confirm = () => onConfirm(alt.trim() || (locale === "tr" ? `"${node.title}" yerine` : `Instead of "${node.title}"`));

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <motion.div
        className="panel-card modal"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <h2 className="form-h" style={{ fontSize: 24 }}>{t.whatif.heading}</h2>
        <p className="form-sub">{t.whatif.sub}</p>

        <div className="swap-row">
          <span className="swap-from">{node.title}</span>
          <span className="swap-arrow">→</span>
        </div>

        <label className="field-label">{t.whatif.instead}</label>
        <textarea
          className="text-input"
          rows={2}
          autoFocus
          value={alt}
          placeholder={t.whatif.placeholder}
          onChange={(e) => setAlt(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); confirm(); } }}
        />

        <div className="form-actions">
          <button className="btn-ghost" onClick={onCancel}>{t.whatif.cancel}</button>
          <button className="btn-primary" onClick={confirm}>{t.whatif.branch}</button>
        </div>
      </motion.div>
    </div>
  );
}
