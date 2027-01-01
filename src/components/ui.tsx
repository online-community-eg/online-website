"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowRight, CircleAlert, RotateCcw } from "lucide-react";
import { useT } from "../i18n";
import type { Resource } from "../lib/useResource";

/** Direction-aware arrow: flips automatically in RTL. */
export function Arrow({ size = 18 }: { size?: number }) {
  return <ArrowRight className="dir-arrow" size={size} aria-hidden strokeWidth={2.2} />;
}

type Variant = "primary" | "secondary" | "ghost" | "light";
export function ButtonLink({
  to,
  children,
  variant = "primary",
  arrow = true,
  className = "",
}: {
  to: string;
  children: ReactNode;
  variant?: Variant;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <Link href={to} className={`btn btn-${variant} ${className}`}>
      <span>{children}</span>
      {arrow && <Arrow />}
    </Link>
  );
}

export function TextLink({
  to,
  children,
  className = "",
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link href={to} className={`text-link ${className}`}>
      <span>{children}</span>
      <Arrow size={16} />
    </Link>
  );
}

export function SectionHeader({
  index,
  eyebrow,
  title,
  lead,
  action,
  tone = "light",
}: {
  index?: string;
  eyebrow?: string;
  title: ReactNode;
  lead?: ReactNode;
  action?: ReactNode;
  tone?: "light" | "dark";
}) {
  return (
    <div className={`section-header section-header-${tone}`}>
      <div>
        {eyebrow && (
          <p className="eyebrow">
            {index && <span className="eyebrow-index">{index}</span>}
            {eyebrow}
          </p>
        )}
        <h2 className="section-title">{title}</h2>
        {lead && <p className="section-lead">{lead}</p>}
      </div>
      {action && <div className="section-action">{action}</div>}
    </div>
  );
}

export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="chip"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function CardSkeletons({
  count = 3,
  variant = "card",
}: {
  count?: number;
  variant?: "card" | "row";
}) {
  const t = useT();
  return (
    <div
      className={variant === "row" ? "stack" : "card-grid"}
      role="status"
      aria-label={t("Loading", "جارٍ التحميل")}
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`skeleton skeleton-${variant}`}>
          <div className="skeleton-media" />
          <div className="skeleton-line w-1/3" />
          <div className="skeleton-line w-4/5" />
          <div className="skeleton-line w-3/5" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden>
        {icon}
      </div>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <div className="error-state" role="alert">
      <CircleAlert aria-hidden size={22} />
      <div>
        <strong>{t("We couldn’t load this content.", "تعذّر تحميل هذا المحتوى.")}</strong>
        <p>{t("Check your connection and try again.", "تحقق من اتصالك ثم أعد المحاولة.")}</p>
      </div>
      <button type="button" className="btn btn-secondary btn-small" onClick={onRetry}>
        <RotateCcw size={16} aria-hidden />
        <span>{t("Try again", "أعد المحاولة")}</span>
      </button>
    </div>
  );
}

/** Renders loading skeletons, an error with retry, or the ready content. */
export function Async<T>({
  resource,
  skeleton,
  children,
}: {
  resource: Resource<T>;
  skeleton?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (resource.status === "loading") return <>{skeleton ?? <CardSkeletons />}</>;
  if (resource.status === "error") return <ErrorState onRetry={resource.retry} />;
  return <>{children(resource.data)}</>;
}

/** Native <dialog> modal with focus handling and Escape support built in. */
export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-body">
        <h2 id="modal-title">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
