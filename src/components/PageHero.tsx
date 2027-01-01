"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useT } from "../i18n";
import { href } from "../lib/router";

/** Shared navy page opening. Big type, short lead, quiet structure lines. */
export default function PageHero({
  eyebrow,
  title,
  lead,
  children,
  trail,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  trail?: { label: string; to: string };
}) {
  const t = useT();
  return (
    <section className="page-hero">
      <div className="page-hero-lines" aria-hidden />
      <div className="container page-hero-inner">
        <nav aria-label={t("Breadcrumb", "مسار التنقل")} className="crumbs">
          <Link href={href("home")}>{t("Home", "الرئيسية")}</Link>
          <span aria-hidden>/</span>
          {trail ? (
            <>
              <Link href={trail.to}>{trail.label}</Link>
              <span aria-hidden>/</span>
            </>
          ) : null}
          <span aria-current="page">{eyebrow}</span>
        </nav>
        <h1 className="page-title">{title}</h1>
        {lead && <p className="page-lead">{lead}</p>}
        {children}
      </div>
    </section>
  );
}
