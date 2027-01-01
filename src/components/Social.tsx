"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";
import { siteConfig, socialNames, socialOrder, type SocialChannel } from "../config/site";
import { useT } from "../i18n";
import { BrandIcon } from "./Icons";
import { useToast } from "./Toast";

/** Only configured official profiles are displayed. */
export function SocialLinks({ variant = "icons" }: { variant?: "icons" | "tiles" }) {
  const t = useT();
  const links = socialOrder
    .map((channel) => ({ channel, name: socialNames[channel], url: siteConfig.social[channel] }))
    .filter((link): link is { channel: SocialChannel; name: string; url: string } => link.url !== null);

  if (links.length === 0) return null;

  return (
    <ul className={`social social-${variant}`}>
      {links.map(({ channel, name, url }) => {
        const inner = (
          <>
            <span className="social-icon">
              <BrandIcon name={channel} size={variant === "tiles" ? 26 : 19} />
            </span>
            {variant === "tiles" ? (
              <span className="social-text">
                <strong>{name}</strong>
                <small>{t("Open profile", "افتح الصفحة")}</small>
              </span>
            ) : (
              <span className="sr-only">{name}</span>
            )}
          </>
        );
        return (
          <li key={channel}>
            <a
              className="social-link"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              title={name}
            >
              {inner}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export function EmailLink({ large = false, subject }: { large?: boolean; subject?: string }) {
  const t = useT();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const email = siteConfig.contactEmail;
  const mailto = `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      toast(t("Email address copied.", "تم نسخ البريد الإلكتروني."), "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(
        t(
          "Copy isn’t available. Select the address instead.",
          "النسخ غير متاح، حدّد العنوان يدويًا.",
        ),
        "error",
      );
    }
  }
  return (
    <div className={`email ${large ? "email-large" : ""}`}>
      <a href={mailto} className="email-link" dir="ltr">
        {large && <Mail aria-hidden size={26} />}
        {email}
      </a>
      {large && (
        <button
          type="button"
          className="icon-button"
          onClick={copy}
          aria-label={t("Copy email address", "نسخ البريد الإلكتروني")}
        >
          {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
        </button>
      )}
    </div>
  );
}
