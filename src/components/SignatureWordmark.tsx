"use client";

import { useEffect, useRef } from "react";
import { useT } from "../i18n";

const letters = [
  { id: "o", char: "O" },
  { id: "n1", char: "N" },
  { id: "l", char: "L" },
  { id: "i", char: "I" },
  { id: "n2", char: "N" },
  { id: "e", char: "E" },
] as const;

/**
 * The footer's signature ONLINE. Renders as static type immediately; the
 * per-letter motion module (JS + CSS) is fetched only when the footer
 * approaches the viewport.
 */
export default function SignatureWordmark() {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || !("IntersectionObserver" in window)) return;
    let detach: (() => void) | undefined;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        import("./wordmark-motion").then(({ attachWordmarkMotion }) => {
          if (!cancelled) detach = attachWordmarkMotion(root);
        });
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(root);
    return () => {
      cancelled = true;
      io.disconnect();
      detach?.();
    };
  }, []);

  return (
    <div className="signature" dir="ltr">
      <div
        ref={ref}
        className="signature-word"
        role="group"
        aria-label="ONLINE"
        data-motion="static"
      >
        {letters.map((letter) => (
          <button
            key={letter.id}
            type="button"
            className={`sig-letter sig-${letter.id}`}
            data-letter={letter.id}
            aria-label={t(`Animate the letter ${letter.char}`, `حرّك الحرف ${letter.char}`)}
          >
            <span className="sig-idle">
              <span className="sig-play">
                {letter.id === "e" ? (
                  <span className="sig-glyph sig-e-glyph">
                    <span className="e-base">E</span>
                    <span className="e-half e-top" aria-hidden>
                      E
                    </span>
                    <span className="e-half e-bottom" aria-hidden>
                      E
                    </span>
                  </span>
                ) : (
                  <span className="sig-glyph">{letter.char}</span>
                )}
                {letter.id === "o" && (
                  <span className="o-orbit" aria-hidden>
                    <span className="o-burst">
                      <i />
                    </span>
                  </span>
                )}
                {letter.id === "i" && (
                  <span className="i-glint" aria-hidden>
                    <i />
                  </span>
                )}
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
