"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

let observer: IntersectionObserver | null = null;
function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer?.unobserve(entry.target); // entrance runs once, then stops costing anything
      }
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0 },
  );
  return observer;
}

type RevealProps = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  stagger?: boolean;
  id?: string;
};

/** Soft entrance on approach. One shared observer for the whole page. */
export default function Reveal({
  as: Tag = "div",
  className = "",
  children,
  stagger = false,
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-in");
      return;
    }
    const o = getObserver();
    o.observe(el);
    return () => o.unobserve(el);
  }, []);
  return (
    <Tag ref={ref} id={id} className={`reveal ${stagger ? "reveal-stagger" : ""} ${className}`}>
      {children}
    </Tag>
  );
}
