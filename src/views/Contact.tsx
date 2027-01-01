"use client";

import { useT } from "../i18n";
import PageHero from "../components/PageHero";
import Reveal from "../components/Reveal";
import { EmailLink, SocialLinks } from "../components/Social";

export default function Contact() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t("Contact", "تواصل معنا")}
        title={
          <>
            {t("Say hello.", "مرحبًا بك.")} <em>{t("We read everything.", "نقرأ كل رسالة.")}</em>
          </>
        }
        lead={t(
          "Questions, ideas or collaborations: reach us by email or on our community channels.",
          "للأسئلة أو الأفكار أو التعاون: راسلنا عبر البريد أو قنوات المجتمع.",
        )}
      />
      <section className="section">
        <div className="container contact-layout">
          <Reveal className="contact-block">
            <p className="eyebrow">
              <span className="eyebrow-index">01</span>
              {t("Email", "البريد الإلكتروني")}
            </p>
            <EmailLink large />
            <p className="fine-print">
              {t(
                "Opens your email app. Use the copy button if you prefer.",
                "يفتح تطبيق البريد لديك، أو استخدم زر النسخ.",
              )}
            </p>
          </Reveal>
          <Reveal className="contact-block">
            <p className="eyebrow">
              <span className="eyebrow-index">02</span>
              {t("Community channels", "قنوات المجتمع")}
            </p>
            <SocialLinks variant="tiles" />
          </Reveal>
        </div>
      </section>
    </>
  );
}
