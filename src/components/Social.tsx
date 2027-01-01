"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";
import { siteConfig, socialNames, socialOrder, type SocialChannel } from "../config/site";
import { useT } from "../i18n";
import { BrandIcon } from "./Icons";
import { useToast } from "./Toast";

/** Social links from config. Unconfigured channels stay visible as clearly marked placeholders. */
export function SocialLinks({ variant = "icons" }: { variant?: "icons" | "tiles" }) {
  const t = useT();
  const toast = useToast();
  return (
    <ul className={`social social-${variant}`}>
      {socialOrder.map((channel: SocialChannel) => {
        const url = siteConfig.social[channel];
        const name = socialNames[channel];
        const inner = (
          <>
            <span className="social-icon">
              {channel === "discord" ? (
                <span aria-hidden style={{ fontSize: variant === "tiles" ? 13 : 11, fontWeight: 700 }}>
                  DC
                </span>
              ) : (
                <BrandIcon name={channel} size={variant === "tiles" ? 26 : 19} />
              )}
            </span>
            {variant === "tiles" ? (
              <span className="social-text">
                <strong>{name}</strong>
                <small>
                  {url ? t("Open profile", "افتح الصفحة") : t("Link coming soon", "الرابط قريبًا")}
                </small>
              </span>
            ) : (
              <span className="sr-only">{name}</span>
            )}
          </>
        );
        return (
          <li key={channel}>
            {url ? (
              <a
                className="social-link"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                title={name}
              >
                {inner}
              </a>
            ) : (
              <a
                className="social-link is-placeholder"
                href="/contact"
                aria-disabled="true"
                title={t(`${name}: link coming soon`, `${name}: الرابط قريبًا`)}
                onClick={(e) => {
                  e.preventDefault();
                  toast(
                    t(
                      `The official ${name} link will be added soon.`,
                      `سيُضاف رابط ${name} الرسمي قريبًا.`,
                    ),
                  );
                }}
              >
                {inner}
              </a>
            )}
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
