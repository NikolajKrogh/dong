import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function getMediaQuery() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(query)
    : undefined;
}

function readPreference() {
  return getMediaQuery()?.matches ?? true;
}

function subscribe(update: () => void) {
  const media = getMediaQuery();
  media?.addEventListener("change", update);
  return () => media?.removeEventListener("change", update);
}

function readServerPreference() {
  return true;
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readPreference, readServerPreference);
}
