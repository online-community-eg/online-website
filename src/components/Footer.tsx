"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { useT } from "../i18n";
import { href } from "../lib/router";
import { promptInstall, usePwa } from "../lib/pwa";
import { useNavItems } from "./Header";
import SignatureWordmark from "./SignatureWordmark";
import { EmailLink, SocialLinks } from "./Social";
import { ButtonLink } from "./ui";

export default function Footer() {
  const t = useT();
  const nav = useNavItems();
  const { install } = usePwa();
  const applications = [
    { to: href("apply", "member"), label: t("Apply as a Member", "التقديم كعضو") },
    { to: href("courses", "register"), label: t("Course Registration", "التسجيل في الدورات") },
  ];
  return (
    <footer className="site-footer">
      <div className="footer-glow" aria-hidden />
      <div className="container footer-inner">
        <div className="footer-invite">
          <p className="footer-statement">
            {t("Keep learning. Keep building.", "نتعلّم معًا، ونبني معًا،")}{" "}
            <em>{t("Stay connected.", "ونبقى على اتصال.")}</em>
          </p>
          <ButtonLink to={href("apply", "member")} variant="light">
            {t("Apply as a Member", "التقديم كعضو")}
          </ButtonLink>
        </div>

        <SignatureWordmark />

        <div className="footer-grid">
          <nav aria-label={t("Footer", "تذييل الصفحة")} className="footer-nav">
            <ul>
              {nav.map((item) => (
                <li key={item.key}>
                  <Link href={href(item.key)}>{item.label}</Link>
                </li>
              ))}
            </ul>
            <ul>
              {applications.map((item) => (
                <li key={item.to}>
                  <Link href={item.to}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="footer-contact">
            <p className="footer-label">{t("Write to us", "راسلنا")}</p>
            <EmailLink />
            <p className="footer-label">{t("Follow ONLINE", "تابع ONLINE")}</p>
            <SocialLinks />
          </div>
        </div>

        <div className="footer-legal">
          <p>© {new Date().getFullYear()} Online Community</p>
          <div className="footer-legal-tools">
            {install && (
              <button type="button" className="footer-install" onClick={promptInstall}>
                <Download size={16} aria-hidden />
                {t("Install app", "تثبيت التطبيق")}
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
