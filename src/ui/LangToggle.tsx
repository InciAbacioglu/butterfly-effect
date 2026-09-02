import { useLocale } from "../i18n/context";

// Small EN | TR switch. Kept intentionally minimal to match the aesthetic.
export default function LangToggle({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale } = useLocale();
  return (
    <div className={"lang-toggle" + (compact ? " compact" : "")} role="group" aria-label="Language">
      <button className={locale === "en" ? "on" : ""} onClick={() => setLocale("en")}>EN</button>
      <span className="sep">·</span>
      <button className={locale === "tr" ? "on" : ""} onClick={() => setLocale("tr")}>TR</button>
    </div>
  );
}
