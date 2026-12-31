import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { HINDI } from "./translations";

export type Language = "hi" | "en";
const STORAGE_KEY = "siwan-language";
export function translate(language: Language, text: string, values: Record<string, string | number> = {}): string {
  const key = text.trim();
  const translated = language === "hi" ? HINDI[key] ?? key : key;
  const filled = translated.replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
  return text.slice(0, text.length - text.trimStart().length) + filled + text.slice(text.trimEnd().length);
}
type LanguageContext = { language: Language; ready: boolean; setLanguage: (language: Language) => void; t: (text: string, values?: Record<string, string | number>) => string };
const Context = createContext<LanguageContext>({ language: "hi", ready: false, setLanguage: () => {}, t: (text, values) => translate("hi", text, values) });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>("hi");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(STORAGE_KEY) === "en") updateLanguage("en"); } catch { /* The switch still works when storage is blocked. */ }
    setReady(true);
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  const setLanguage = useCallback((next: Language) => {
    updateLanguage(next);
    try { localStorage.setItem(STORAGE_KEY, next); } catch { /* Keep the in-page choice. */ }
  }, []);
  const t = useCallback((text: string, values?: Record<string, string | number>) => translate(language, text, values), [language]);
  const value = useMemo(() => ({ language, ready, setLanguage, t }), [language, ready, setLanguage, t]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useLanguage() { return useContext(Context); }
export function LanguageSwitch() {
  const { language, ready, setLanguage } = useLanguage();
  return (
    <div role="group" aria-label="Language / भाषा" data-testid={ready ? "language-ready" : "language-loading"} className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-current/25 p-0.5 text-xs">
      <button type="button" lang="hi" aria-pressed={language === "hi"} onClick={() => setLanguage("hi")} className="rounded px-2 py-1 font-semibold transition-colors hover:bg-current/10 aria-pressed:bg-saffron aria-pressed:text-navy">हिन्दी</button>
      <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")} className="rounded px-2 py-1 font-semibold transition-colors hover:bg-current/10 aria-pressed:bg-saffron aria-pressed:text-navy">English</button>
    </div>
  );
}
