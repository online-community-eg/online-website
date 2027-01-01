"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Transparently upgrades legacy Vite hash bookmarks to canonical App Router URLs.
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
      const normalized = `/${rawPath.replace(/^\/+|\/+$/g, "")}`;
      if (normalized === "/join") {
        router.replace("/apply/member");
        return;
      }
      if (normalized === "/teach") {
        router.replace("/apply/member");
        return;
      }
      if (normalized === "/register") {
        router.replace("/courses/register");
        return;
      }
      router.replace(normalized);
    };

    redirectIfHashRoute();
    window.addEventListener("hashchange", redirectIfHashRoute);
    return () => window.removeEventListener("hashchange", redirectIfHashRoute);
  }, [router]);

  return null;
}
