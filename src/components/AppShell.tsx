"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { LangProvider, useT, type Lang } from "../i18n";
import { pathnameToPageKey } from "../lib/router";
import { startPwa } from "../lib/pwa";
import Header from "./Header";
import Footer from "./Footer";
import PwaNotices from "./PwaNotices";
import HashRedirect from "./HashRedirect";
import { ToastProvider } from "./Toast";

const LANG_KEY = "online:lang"; // language preference only; never personal data

function ShellInner({
  onLangChange,
  children,
}: {
  onLangChange: (lang: Lang) => void;
  children: ReactNode;
}) {
  const t = useT();
  const pathname = usePathname();
  const page = pathnameToPageKey(pathname);
  const mainRef = useRef<HTMLElement>(null);
  const firstRoute = useRef(true);

  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <>
      <HashRedirect />
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
      >
        {t("Skip to content", "تخطّ إلى المحتوى")}
      </a>
      <div id="top-sentinel" aria-hidden />
      <Header page={page} onLangChange={onLangChange} />
      <main id="main" ref={mainRef} tabIndex={-1} key={pathname} className="page-enter">
        {children}
      </main>
      <Footer />
      <PwaNotices />
    </>
  );
}

/**
 * Shared interactive shell preserving the exact Vite app markup,
 * language switcher, RTL/LTR view transition, toasts, and PWA lifecycle.
 * Starts as `"en"` on both SSR and initial hydration to avoid mismatches,
 * then syncs any saved `"ar"` preference immediately on mount (while the
 * pre-paint script in `app/layout.tsx` prevents any RTL flash).
 */
export default function AppShell({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const hydrated = useRef(false);

  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      try {
        if (localStorage.getItem(LANG_KEY) === "ar") {
          setLangState("ar");
          return;
        }
      } catch {
        /* storage unavailable */
      }
    }
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);

  useEffect(() => startPwa(), []);

  const setLang = useCallback(
    (next: Lang) => {
      if (next === lang) return;
      const apply = () => flushSync(() => setLangState(next));
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reduced && "startViewTransition" in document) {
        (document as Document & { startViewTransition: (cb: () => void) => void }).startViewTransition(apply);
      } else {
        apply();
      }
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return (
    <LangProvider value={value}>
      <ToastProvider>
        <ShellInner onLangChange={setLang}>{children}</ShellInner>
      </ToastProvider>
    </LangProvider>
  );
}
