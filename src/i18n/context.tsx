import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { STRINGS, type Locale, type UIStrings } from "./ui";

interface LocaleCtx {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: UIStrings;
}

const Ctx = createContext<LocaleCtx | null>(null);

function detectInitial(): Locale {
  if (typeof window === "undefined") return "en";
  try {
    const saved = localStorage.getItem("be-locale");
    if (saved === "tr" || saved === "en") return saved;
  } catch { /* ignore */ }
  const nav = (navigator.language || "").toLowerCase();
  return nav.startsWith("tr") ? "tr" : "en";
}

export function LocaleProvider({ children, initial }: { children: ReactNode; initial?: Locale }) {
  const [locale, setLocaleState] = useState<Locale>(initial ?? detectInitial());

  const setLocale = (l: Locale) => {
    setLocaleState(l);
    try { localStorage.setItem("be-locale", l); } catch { /* ignore */ }
  };

  useEffect(() => {
    if (typeof document !== "undefined") document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t: STRINGS[locale] }), [locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLocale(): LocaleCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLocale must be used within LocaleProvider");
  return c;
}
