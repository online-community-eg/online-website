"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Download, Languages, Menu, X } from "lucide-react";
import { useLang, useT, type Lang } from "../i18n";
import { href, type PageKey } from "../lib/router";
import { promptInstall, usePwa } from "../lib/pwa";
import { LogoMark } from "./Icons";
import { ButtonLink } from "./ui";

export function useNavItems() {
  const t = useT();
  return [
    { key: "about", label: t("About", "من نحن") },
    { key: "news", label: t("News", "الأخبار") },
    { key: "events", label: t("Events", "الفعاليات") },
    { key: "courses", label: t("Courses", "الدورات") },
    { key: "instructors", label: t("Instructors", "المدربون") },
    { key: "partnerships", label: t("Partnerships", "الشراكات") },
    { key: "contact", label: t("Contact", "تواصل معنا") },
  ] as const;
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href={href("home")} className={`brand ${className}`} aria-label="ONLINE — home" dir="ltr">
      <LogoMark size={48} />
    </Link>
  );
}

export function LanguageSwitch({ onChange }: { onChange: (lang: Lang) => void }) {
  const { lang } = useLang();
  const t = useT();
  const nextLang: Lang = lang === "en" ? "ar" : "en";
  return (
    <button
      type="button"
      className="lang-switch"
      lang={nextLang}
      aria-label={t("Switch to Arabic", "Switch to English")}
      title={t("Switch to Arabic", "Switch to English")}
      onClick={() => onChange(nextLang)}
    >
      <Languages size={19} aria-hidden />
    </button>
  );
}

export default function Header({
  page,
  onLangChange,
}: {
  page: PageKey;
  onLangChange: (lang: Lang) => void;
}) {
  const t = useT();
  const items = useNavItems();
  const { install } = usePwa();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [page]);

  useEffect(() => {
    const sentinel = document.getElementById("top-sentinel");
    if (!sentinel) return;
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const bar = toggleRef.current?.closest("header");
    const syncTop = () => {
      if (bar && panelRef.current) {
        const bottom = Math.max(0, Math.round(bar.getBoundingClientRect().bottom));
        panelRef.current.style.setProperty("--menu-top", `${bottom}px`);
      }
    };
    syncTop();
    document.body.classList.add("menu-open");
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 1180px)").matches) setOpen(false);
      else syncTop();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", syncTop, { passive: true });
    return () => {
      document.body.classList.remove("menu-open");
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", syncTop);
    };
  }, [open]);

  return (
    <>
      <header className={`site-header ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
        <div className="container header-bar">
          <Wordmark />
          <nav className="main-nav" aria-label={t("Main", "الرئيسية")}>
            {items.map((item) => (
              <Link
                key={item.key}
                href={href(item.key)}
                className="nav-link"
                aria-current={page === item.key ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="header-tools">
            <LanguageSwitch onChange={onLangChange} />
            <ButtonLink to={href("apply", "member")} className="header-cta">
              {t("Apply as a Member", "التقديم كعضو")}
            </ButtonLink>
            <button
              ref={toggleRef}
              type="button"
              className="menu-toggle"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t("Close menu", "إغلاق القائمة") : t("Open menu", "فتح القائمة")}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
            </button>
          </div>
        </div>
      </header>
      <div id="mobile-menu" ref={panelRef} className="mobile-menu" data-open={open} inert={!open}>
        <div className="container mobile-menu-inner">
          <nav aria-label={t("Main", "الرئيسية")} className="mobile-links">
            {items.map((item, i) => (
              <Link
                key={item.key}
                href={href(item.key)}
                style={{ "--i": i } as CSSProperties}
                aria-current={page === item.key ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <span className="mobile-index">{String(i + 1).padStart(2, "0")}</span>
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mobile-foot">
            <div className="mobile-foot-actions">
              <Link
                className="mobile-foot-teach-link"
                href={href("apply", "member")}
                onClick={() => setOpen(false)}
              >
                {t("Apply as a Member", "التقديم كعضو")}
              </Link>
              <Link
                className="mobile-foot-teach-link"
                href={href("courses", "register")}
                onClick={() => setOpen(false)}
              >
                {t("Course Registration", "التسجيل في الدورات")}
              </Link>
            </div>
            {install && (
              <button type="button" className="btn btn-ghost" onClick={promptInstall}>
                <Download size={18} aria-hidden />
                <span>{t("Install app", "تثبيت التطبيق")}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
