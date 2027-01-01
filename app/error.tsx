"use client";

import { ErrorState } from "../src/components/ui";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="section">
      <div className="container">
        <ErrorState onRetry={reset} />
      </div>
    </section>
  );
}
