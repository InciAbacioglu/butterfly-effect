import { useState } from "react";
import { motion } from "framer-motion";
import type { DecisionInput } from "../sim/types";
import { useLocale } from "../i18n/context";
import LangToggle from "./LangToggle";

interface Props { onSubmit: (input: DecisionInput) => void; onBack: () => void; }

export default function DecisionForm({ onSubmit, onBack }: Props) {
  const { t } = useLocale();
  const [text, setText] = useState("");
  const [when, setWhen] = useState("today");
  const [importance, setImportance] = useState(3);

  const submit = () => {
    if (!text.trim()) return;
    onSubmit({ text: text.trim(), when, importance });
  };

  return (
    <div className="app">
      <div className="starfield" />
      <div className="landing-lang"><LangToggle /></div>
      <div className="layer">
        <motion.div
          className="panel-card"
          initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
        >
          <h2 className="form-h">{t.form.heading}</h2>
          <p className="form-sub">{t.form.sub}</p>

          <label className="field-label">{t.form.whatHappened}</label>
          <textarea
            className="text-input"
            rows={2}
            autoFocus
            value={text}
            placeholder={t.form.placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
          />
          <div className="examples">
            {t.form.examples.map((ex) => (
              <button key={ex} className="chip" onClick={() => setText(ex)}>{ex}</button>
            ))}
          </div>

          <div className="row">
            <div className="col">
              <label className="field-label">{t.form.whenLabel}</label>
              <div className="seg">
                {t.form.whens.map((w) => (
                  <button key={w.id} className={when === w.id ? "on" : ""} onClick={() => setWhen(w.id)}>{w.label}</button>
                ))}
              </div>
            </div>
            <div className="col">
              <label className="field-label">{t.form.importanceLabel}</label>
              <div className="dots">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    className={"dot" + (n <= importance ? " on" : "")}
                    onClick={() => setImportance(n)}
                    aria-label={`${t.form.importanceLabel} ${n}`}
                  />
                ))}
                <span className="hint" style={{ marginLeft: 6 }}>{t.form.importanceWords[importance - 1]}</span>
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn-ghost" onClick={onBack}>{t.form.back}</button>
            <button className="btn-primary" disabled={!text.trim()} onClick={submit}>{t.form.simulate}</button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
