"use client";

import { useSyncExternalStore } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
type State = {
  waiting: ServiceWorker | null;
  install: InstallPromptEvent | null;
  offline: boolean;
};

let state: State = {
  waiting: null,
  install: null,
  offline: false,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let started = false;
/** Registers the service worker (production only) and tracks install/update/offline state. */
export function startPwa() {
  if (started || typeof window === "undefined") return;
  started = true;
  if (!navigator.onLine) set({ offline: true });
  window.addEventListener("online", () => set({ offline: false }));
  window.addEventListener("offline", () => set({ offline: true }));
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    set({ install: e as InstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => set({ install: null }));
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker
    .register("/sw.js?v=next-v1", { scope: "/" })
    .then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) set({ waiting: reg.waiting });
      reg.addEventListener("updatefound", () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller)
            set({ waiting: worker });
        });
      });
    })
    .catch(() => {});
}

export function usePwa() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export function applyUpdate() {
  const worker = state.waiting;
  if (!worker) return;
  navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), {
    once: true,
  });
  worker.postMessage("activate");
}
export const dismissUpdate = () => set({ waiting: null });

export async function promptInstall() {
  const prompt = state.install;
  if (!prompt) return;
  await prompt.prompt();
  await prompt.userChoice.catch(() => null);
  set({ install: null });
}
