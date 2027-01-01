"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, FileText, LoaderCircle, Trash2, UploadCloud } from "lucide-react";
import { formatNumber, useLang, useT } from "../i18n";
import { siteConfig } from "../config/site";
import { isPdf } from "../services/validation";

type BaseProps = {
  id: string;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
};

function FieldShell({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: BaseProps & { children: ReactNode }) {
  const t = useT();
  return (
    <div className={`field ${error ? "has-error" : ""}`}>
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? (
          <span className="field-optional">{t("Optional", "اختياري")}</span>
        ) : (
          <span className="field-required" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({
  value,
  onChange,
  type = "text",
  autoComplete,
  inputMode,
  ltr,
  placeholder,
  ...base
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  type?: "text" | "email" | "tel" | "url" | "number";
  autoComplete?: string;
  inputMode?: "text" | "email" | "tel" | "url" | "numeric";
  ltr?: boolean;
  placeholder?: string;
}) {
  return (
    <FieldShell {...base}>
      <input
        id={base.id}
        name={base.id}
        className="input"
        type={type}
        value={value}
        dir={ltr ? "ltr" : undefined}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        maxLength={type === "url" ? 300 : 160}
        min={type === "number" ? 0 : undefined}
        aria-invalid={Boolean(base.error)}
        aria-required={!base.optional}
        aria-describedby={describedBy(base.id, base.hint, base.error)}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  value,
  onChange,
  maxLength = 1500,
  placeholder,
  ...base
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  placeholder?: string;
}) {
  const { lang } = useLang();
  return (
    <FieldShell {...base}>
      <textarea
        id={base.id}
        name={base.id}
        className="input textarea"
        value={value}
        maxLength={maxLength}
        rows={4}
        placeholder={placeholder}
        aria-invalid={Boolean(base.error)}
        aria-required={!base.optional}
        aria-describedby={describedBy(base.id, base.hint, base.error)}
        onChange={(e) => onChange(e.target.value)}
      />
      <span className="char-count" aria-hidden>
        {formatNumber(value.length, lang)} / {formatNumber(maxLength, lang)}
      </span>
    </FieldShell>
  );
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder,
  ...base
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  return (
    <FieldShell {...base}>
      <div className="select-wrap">
        <select
          id={base.id}
          name={base.id}
          className="input select"
          value={value}
          aria-invalid={Boolean(base.error)}
          aria-required={!base.optional}
          aria-describedby={describedBy(base.id, base.hint, base.error)}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
    </FieldShell>
  );
}

export function ChoiceGroup({
  id,
  legend,
  hint,
  error,
  options,
  selected,
  max,
  onChange,
  status,
}: {
  id: string;
  legend: string;
  hint?: string;
  error?: string;
  options: { value: string; label: string; detail?: ReactNode }[];
  selected: string[];
  max?: number;
  onChange: (next: string[]) => void;
  status?: string;
}) {
  const atMax = max != null && selected.length >= max;
  return (
    <fieldset
      id={id}
      className={`choice-group ${error ? "has-error" : ""}`}
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      tabIndex={-1}
    >
      <legend className="field-label">
        {legend}{" "}
        <span className="field-required" aria-hidden>
          *
        </span>
      </legend>
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <div className="choices">
        {options.map((o) => {
          const checked = selected.includes(o.value);
          const disabled = !checked && atMax;
          return (
            <label
              key={o.value}
              className={`choice ${checked ? "is-checked" : ""} ${disabled ? "is-disabled" : ""}`}
            >
              <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [...selected, o.value]
                      : selected.filter((v) => v !== o.value),
                  )
                }
              />
              <span className="choice-box" aria-hidden>
                <Check size={14} strokeWidth={3} />
              </span>
              <span className="choice-text">
                <strong>{o.label}</strong>
                {o.detail && <span className="choice-detail">{o.detail}</span>}
              </span>
            </label>
          );
        })}
      </div>
      {status && (
        <p className="choice-status" aria-live="polite">
          {status}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

export type UploadError = "required" | "type" | "size";

export function FileUpload({
  id,
  label,
  value,
  onChange,
  error,
}: {
  id: string;
  label: string;
  value: File | null;
  onChange: (file: File | null, problem?: UploadError) => void;
  error?: string;
}) {
  const t = useT();
  const { lang } = useLang();
  const [checking, setChecking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const attempt = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const maxMb = siteConfig.upload.maxBytes / 1024 / 1024;

  async function accept(file?: File) {
    if (!file) return;
    const current = ++attempt.current;
    setChecking(true);
    const ok = await isPdf(file, siteConfig.upload.maxBytes);
    if (current !== attempt.current) return;
    setChecking(false);
    if (ok) onChange(file);
    else onChange(null, file.size > siteConfig.upload.maxBytes ? "size" : "type");
    if (input.current) input.current.value = "";
  }

  const size = value
    ? `${formatNumber(Math.max(0.1, Math.round((value.size / 1024 / 1024) * 10) / 10), lang)} ${t("MB", "ميغابايت")}`
    : "";
  return (
    <div className={`field ${error ? "has-error" : ""}`}>
      <span className="field-label" id={`${id}-label`}>
        {label}{" "}
        <span className="field-required" aria-hidden>
          *
        </span>
      </span>
      {value && !checking ? (
        <div className="upload-file">
          <span className="upload-file-icon">
            <FileText size={22} aria-hidden />
          </span>
          <span className="upload-file-text">
            <strong dir="auto">{value.name}</strong>
            <small>
              {size} · {t("Ready to upload", "جاهز للرفع")}
            </small>
          </span>
          <button
            type="button"
            className="icon-button"
            onClick={() => onChange(null)}
            aria-label={t("Remove file", "إزالة الملف")}
          >
            <Trash2 size={18} aria-hidden />
          </button>
        </div>
      ) : (
        <label
          className={`dropzone ${dragging ? "is-dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            accept(e.dataTransfer.files[0]);
          }}
        >
          <input
            ref={input}
            id={id}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            aria-labelledby={`${id}-label`}
            aria-describedby={error ? `${id}-error` : `${id}-hint`}
            aria-invalid={Boolean(error)}
            onChange={(e) => accept(e.target.files?.[0])}
          />
          {checking ? (
            <LoaderCircle className="spin" size={28} aria-hidden />
          ) : (
            <UploadCloud size={28} aria-hidden strokeWidth={1.6} />
          )}
          <span className="dropzone-title">
            {checking
              ? t("Checking your file…", "جارٍ فحص الملف…")
              : t("Drop your CV here or browse", "أفلت سيرتك الذاتية هنا أو تصفّح")}
          </span>
          <span className="dropzone-hint" id={`${id}-hint`}>
            {t(
              `PDF only · up to ${maxMb} MB`,
              `ملف PDF فقط · حتى ${formatNumber(maxMb, lang)} ميغابايت`,
            )}
          </span>
        </label>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function Consent({
  checked,
  onChange,
  error,
  purpose,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  error?: string;
  purpose: string;
}) {
  const t = useT();
  return (
    <div className={`consent ${error ? "has-error" : ""}`}>
      <label className="consent-label">
        <input
          type="checkbox"
          id="consent"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "consent-error" : "consent-note"}
        />
        <span className="choice-box" aria-hidden>
          <Check size={14} strokeWidth={3} />
        </span>
        <span>
          {t(
            "I agree that ONLINE may process the information I provide to ",
            "أوافق على أن يعالج ONLINE المعلومات التي أقدّمها من أجل ",
          )}
          {purpose}
          {t(", and contact me about it.", "، والتواصل معي بشأنه.")}{" "}
          <span className="field-required" aria-hidden>
            *
          </span>
        </span>
      </label>
      <p className="field-hint" id="consent-note">
        {t(
          "Your details are used only for this request, are never published, and are not stored in this browser.",
          "تُستخدم بياناتك لهذا الطلب فقط، ولا تُنشر أبدًا، ولا تُحفظ في هذا المتصفح.",
        )}
      </p>
      {error && (
        <p className="field-error" id="consent-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  const t = useT();
  const { lang } = useLang();
  return (
    <ol className="stepper" aria-label={t("Progress", "التقدّم")}>
      {steps.map((s, i) => (
        <li
          key={s}
          className={i < current ? "is-done" : i === current ? "is-current" : ""}
          aria-current={i === current ? "step" : undefined}
        >
          <span className="stepper-num">
            {i < current ? (
              <Check size={14} strokeWidth={3} aria-hidden />
            ) : (
              formatNumber(i + 1, lang)
            )}
          </span>
          <span className="stepper-label">{s}</span>
        </li>
      ))}
    </ol>
  );
}
