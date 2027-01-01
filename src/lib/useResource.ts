"use client";

import { useEffect, useState } from "react";

export type Resource<T> =
  | { status: "loading"; data?: undefined; retry: () => void }
  | { status: "ready"; data: T; retry: () => void }
  | { status: "error"; data?: undefined; retry: () => void };

/**
 * Loads data through the service layer and exposes loading / ready / error states.
 * When `initialData` and `initialDeps` are supplied from a Server Component, the
 * initial HTML renders real content immediately without a skeleton flash and only
 * re-fetches when `deps` change (e.g. language switch, pagination, filter) or retry.
 */
export function useResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
  deps: unknown[],
  options?: { initialData?: T; initialDeps?: unknown[] },
): Resource<T> {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; status: "ready" | "error"; data?: T } | null>(
    null,
  );
  const key = JSON.stringify([...deps, attempt]);
  const hasInitial = options !== undefined && options.initialData !== undefined;
  const initialKey = hasInitial ? JSON.stringify([...(options.initialDeps ?? deps), 0]) : null;
  const usingInitial = hasInitial && attempt === 0 && key === initialKey;

  useEffect(() => {
    if (usingInitial) return;
    let active = true;
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => active && setState({ key, status: "ready", data }),
      () => active && !controller.signal.aborted && setState({ key, status: "error" }),
    );
    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, usingInitial]);

  const retry = () => setAttempt((n) => n + 1);
  if (usingInitial) return { status: "ready", data: options.initialData as T, retry };
  if (!state || state.key !== key) return { status: "loading", retry };
  return state.status === "ready"
    ? { status: "ready", data: state.data as T, retry }
    : { status: "error", retry };
}
