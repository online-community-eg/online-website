import "./wordmark-motion.css";

/**
 * Lazy-loaded behaviour for the footer wordmark.
 * - Idle motion runs only while the wordmark is on screen and the tab is visible.
 * - Hover, focus or tap plays a letter's own choreography once, to completion,
 *   so there are no abrupt jumps when the pointer leaves mid-animation.
 * - Everything is CSS transform/opacity; no animation loop runs in JS.
 */
export function attachWordmarkMotion(root: HTMLElement): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let inView = false;

  const sync = () => {
    const active = inView && document.visibilityState === "visible" && !reduced.matches;
    root.dataset.motion = active ? "on" : "paused";
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      sync();
    },
    { threshold: 0 },
  );
  io.observe(root);
  root.classList.add("sig-word-live");

  const letters = Array.from(root.querySelectorAll<HTMLElement>("[data-letter]"));
  const play = (event: Event) => {
    const letter = event.currentTarget as HTMLElement;
    if (letter.classList.contains("is-playing")) return;
    letter.classList.add("is-playing");
  };
  const finish = (event: AnimationEvent) => {
    if (!event.animationName.startsWith("sig-play-") || event.pseudoElement) return;
    (event.currentTarget as HTMLElement).classList.remove("is-playing");
  };

  for (const letter of letters) {
    letter.addEventListener("pointerenter", play);
    letter.addEventListener("focus", play);
    letter.addEventListener("click", play);
    letter.addEventListener("animationend", finish);
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  sync();

  return () => {
    io.disconnect();
    document.removeEventListener("visibilitychange", sync);
    reduced.removeEventListener("change", sync);
    for (const letter of letters) {
      letter.removeEventListener("pointerenter", play);
      letter.removeEventListener("focus", play);
      letter.removeEventListener("click", play);
      letter.removeEventListener("animationend", finish);
      letter.classList.remove("is-playing");
    }
    root.classList.remove("sig-word-live");
    root.dataset.motion = "static";
  };
}
