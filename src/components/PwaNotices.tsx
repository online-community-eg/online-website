"use client";

import { RefreshCw, WifiOff } from "lucide-react";
import { useT } from "../i18n";
import { applyUpdate, dismissUpdate, usePwa } from "../lib/pwa";

export default function PwaNotices() {
  const t = useT();
  const { waiting, offline } = usePwa();
  if (!waiting && !offline) return null;
  return (
    <aside className="pwa-notice" role="status" aria-live="polite">
      {offline ? (
        <>
          <WifiOff size={18} aria-hidden />
          <span>
            {t(
              "You’re offline. Saved public pages are still available.",
              "أنت غير متصل. الصفحات العامة المحفوظة ما زالت متاحة.",
            )}
          </span>
        </>
      ) : (
        <>
          <RefreshCw size={18} aria-hidden />
          <span>{t("A new version of ONLINE is ready.", "يتوفر إصدار جديد من ONLINE.")}</span>
          <button type="button" className="pwa-action" onClick={applyUpdate}>
            {t("Update", "تحديث")}
          </button>
          <button type="button" className="pwa-later" onClick={dismissUpdate}>
            {t("Later", "لاحقًا")}
          </button>
        </>
      )}
    </aside>
  );
}
