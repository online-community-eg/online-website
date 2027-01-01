"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useT } from "../i18n";

export interface StudentTrackOption {
  value: string;
  label: string;
}

/**
 * Accessible searchable single-select dropdown dedicated to Student Learning Tracks.
 * Supports disabling an already-selected option and clearing optional choices.
 */
export function StudentTrackSelect({
  id,
  label,
  hint,
  error,
  placeholder,
  searchPlaceholder,
  options,
  value,
  disabledValues = [],
  optional = false,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder: string;
  searchPlaceholder: string;
  options: StudentTrackOption[];
  value: string;
  disabledValues?: string[];
  optional?: boolean;
  onChange: (next: string) => void;
  disabled?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((opt) => opt.value === value);
  const q = query.trim().toLowerCase();
  const filtered = q
    ? options.filter(
        (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q),
      )
    : options;

  useEffect(() => {
    if (!open) return;
    const firstEnabled = filtered.findIndex((o) => !disabledValues.includes(o.value));
    setHighlight(firstEnabled >= 0 ? firstEnabled : 0);
    searchRef.current?.focus();
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function choose(optionValue: string) {
    if (disabledValues.includes(optionValue)) return;
    onChange(optionValue);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }

  function handleSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      let next = highlight + 1;
      while (next < filtered.length && disabledValues.includes(filtered[next].value)) next += 1;
      if (next < filtered.length) setHighlight(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      let prev = highlight - 1;
      while (prev >= 0 && disabledValues.includes(filtered[prev].value)) prev -= 1;
      if (prev >= 0) setHighlight(prev);
    } else if (e.key === "Enter" && filtered[highlight]) {
      e.preventDefault();
      choose(filtered[highlight].value);
    }
  }

  const listboxId = `${id}-listbox`;

  return (
    <div
      ref={rootRef}
      className={`field searchable-select ${open ? "is-open" : ""} ${error ? "has-error" : ""}`}
    >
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
      {hint && !error && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <div className="ss-control">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className={`input ss-trigger ${selected ? "has-value" : ""}`}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-required={!optional}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          disabled={disabled}
          onClick={() => {
            if (!disabled) setOpen((prev) => !prev);
          }}
        >
          <span>{selected ? selected.label : placeholder}</span>
          <ChevronDown size={18} aria-hidden className="ss-chevron" />
        </button>
        {optional && selected && (
          <button
            type="button"
            className="draft-clear"
            style={{ marginTop: "0.35rem" }}
            onClick={() => {
              onChange("");
              triggerRef.current?.focus();
            }}
          >
            <X size={14} aria-hidden />
            {t("Clear second track", "إزالة المسار الثاني")}
          </button>
        )}
        {open && (
          <div className="ss-popover">
            <div className="ss-search-wrap">
              <Search size={16} aria-hidden />
              <input
                ref={searchRef}
                type="search"
                className="ss-search"
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                aria-controls={listboxId}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlight(0);
                }}
                onKeyDown={handleSearchKey}
              />
              {query && (
                <button
                  type="button"
                  className="ss-clear"
                  aria-label={t("Clear search", "مسح البحث")}
                  onClick={() => setQuery("")}
                >
                  <X size={14} aria-hidden />
                </button>
              )}
            </div>
            <ul id={listboxId} role="listbox" className="ss-list" aria-label={label}>
              {filtered.length === 0 ? (
                <li className="ss-empty">{t("No matching tracks", "لا توجد مسارات مطابقة")}</li>
              ) : (
                filtered.map((opt, idx) => {
                  const isDisabled = disabledValues.includes(opt.value);
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === highlight && !isDisabled;
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      aria-disabled={isDisabled}
                      className={`ss-option ${isSelected ? "is-selected" : ""} ${isHighlighted ? "is-highlighted" : ""} ${isDisabled ? "is-disabled" : ""}`}
                      style={isDisabled ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                      onMouseEnter={() => !isDisabled && setHighlight(idx)}
                      onClick={() => choose(opt.value)}
                    >
                      <span>
                        {opt.label}
                        {isDisabled && ` — ${t("Already selected", "مختار بالفعل")}`}
                      </span>
                      {isSelected && <Check size={16} aria-hidden />}
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
