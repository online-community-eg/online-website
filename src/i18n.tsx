"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";

export type Lang = "en" | "ar";
export type Localized = { en: string; ar: string };

type LangState = { lang: Lang; setLang: (lang: Lang) => void };
const LangContext = createContext<LangState>({ lang: "en", setLang: () => {} });

export function LangProvider({ value, children }: { value: LangState; children: ReactNode }) {
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** `t(english, arabic)` keeps both versions of a string side by side. */
export function useT() {
  const { lang } = useLang();
  return useCallback((en: string, ar: string) => (lang === "ar" ? ar : en), [lang]);
}

export const pick = (value: Localized, lang: Lang) => value[lang];

const locales: Record<Lang, string> = { en: "en-GB", ar: "ar-EG" };

export function formatDate(
  iso: string,
  lang: Lang,
  options: Intl.DateTimeFormatOptions = { dateStyle: "long" },
) {
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return "";
  return new Intl.DateTimeFormat(locales[lang], { timeZone: "Africa/Cairo", ...options }).format(
    time,
  );
}

export const formatNumber = (value: number, lang: Lang) =>
  new Intl.NumberFormat(locales[lang]).format(value);
