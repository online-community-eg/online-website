"use client";

import { Compass } from "lucide-react";
import { useT } from "../i18n";
import { href } from "../lib/router";
import { ButtonLink, EmptyState } from "../components/ui";

export default function NotFound() {
  const t = useT();
  return (
    <section className="section">
      <div className="container">
        <p className="eyebrow">404</p>
        <EmptyState
          icon={<Compass size={28} />}
          title={t("This page doesn’t exist", "هذه الصفحة غير موجودة")}
          body={t("The link may be out of date.", "ربما يكون الرابط قديمًا.")}
          action={
            <ButtonLink to={href("home")}>{t("Back to home", "العودة إلى الرئيسية")}</ButtonLink>
          }
        />
      </div>
    </section>
  );
}
