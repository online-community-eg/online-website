"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useT } from "../i18n";

export interface ChoiceOption {
  value: string;
  label: string;
}

/** Accessible single-choice radio group matching ONLINE's design system. */
export function RadioGroup({
  id,
  name,
  legend,
  hint,
  error,
  options,
  value,
  onChange,
  optional = false,
  compact = false,
}: {
  id: string;
  name: string;
  legend: string;
  hint?: string;
  error?: string;
  options: ChoiceOption[];
  value: string;
  onChange: (next: string) => void;
  optional?: boolean;
  compact?: boolean;
}) {
  const t = useT();
  return (
    <fieldset
      id={id}
      className={`radio-group ${compact ? "is-compact" : ""} ${error ? "has-error" : ""}`}
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      tabIndex={-1}
    >
      <legend className="field-label">
        {legend}
        {optional ? (
          <span className="field-optional">{t("Optional", "اختياري")}</span>
        ) : (
          <span className="field-required" aria-hidden>
            *
          </span>
        )}
      </legend>
      {hint && !error && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      <div className="radio-options">
        {options.map((option) => {
          const checked = value === option.value;
          return (
            <label key={option.value} className={`radio-option ${checked ? "is-checked" : ""}`}>
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
              />
              <span className="radio-dot" aria-hidden />
              <span className="radio-text">{option.label}</span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </fieldset>
  );
}

/** Accessible searchable single-select dropdown for long option lists. */
export function SearchableSelect({
  id,
  label,
  hint,
  error,
  placeholder,
  searchPlaceholder,
  options,
  value,
  onChange,
  disabled = false,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder: string;
  searchPlaceholder: string;
  options: ChoiceOption[];
  value: string;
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
    setHighlight(0);
    searchRef.current?.focus();
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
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
    onChange(optionValue);
    setOpen(false);
    setQuery("");
    triggerRef.current?.focus();
  }

  function handleSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(0, filtered.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" && filtered[highlight]) {
      e.preventDefault();
      choose(filtered[highlight].value);
    }
  }

  const listboxId = `${id}-listbox`;

  return (
    <div ref={rootRef} className={`field searchable-select ${open ? "is-open" : ""} ${error ? "has-error" : ""}`}>
      <label htmlFor={id} className="field-label">
        {label}
        <span className="field-required" aria-hidden>
          *
        </span>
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
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === highlight;
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      className={`ss-option ${isSelected ? "is-selected" : ""} ${isHighlighted ? "is-highlighted" : ""}`}
                      onMouseEnter={() => setHighlight(idx)}
                      onClick={() => choose(opt.value)}
                    >
                      <span>{opt.label}</span>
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
