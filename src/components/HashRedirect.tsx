"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const ALLOWED_LEGACY_PREFIXES = new Set([
  "about",
  "news",
  "events",
  "courses",
  "instructors",
  "partnerships",
  "contact",
  "apply",
]);

/**
 * Transparently upgrades legacy Vite hash bookmarks (e.g. `/#/about`,
 * `/#/news/my-story`, `/#/apply/student`) to canonical App Router path URLs.
 */
export default function HashRedirect() {
  const router = useRouter();

  useEffect(() => {
    const redirectIfHashRoute = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#/")) return;
      const rawPath = hash.slice(2);
      if (!rawPath) {
        router.replace("/");
        return;
      }
      const [first = ""] = rawPath.split("/");
      if (!ALLOWED_LEGACY_PREFIXES.has(first)) return;
      const normalized = `/${rawPath.replace(/^\/+|\/+$/g, "")}`;
      if (normalized === "/apply") return;
      router.replace(normalized);
    };

    redirectIfHashRoute();
    window.addEventListener("hashchange", redirectIfHashRoute);
    return () => window.removeEventListener("hashchange", redirectIfHashRoute);
  }, [router]);

  return null;
}
