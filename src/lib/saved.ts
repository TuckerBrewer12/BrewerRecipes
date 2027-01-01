"use client";

import { useSyncExternalStore } from "react";

import { readKept, writeKept } from "./kept";

// Each person's saved recipes, kept on their own device.
const listeners = new Set<() => void>();
const NONE: string[] = [];
let held: { key: string; text: string; ids: string[] } | undefined;

function read(key: string): string[] {
  const ids = readKept<string[]>(key) ?? NONE;
  const text = ids.join();
  if (held?.key !== key || held.text !== text) held = { key, text, ids };
  return held.ids;
}

/** Null until the browser has looked. */
export function useSaved(memberId: string) {
  const key = `saved:${memberId}`;
  const ids = useSyncExternalStore<string[] | null>(
    (l) => {
      listeners.add(l);
      window.addEventListener("storage", l);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", l);
      };
    },
    () => read(key),
    () => null,
  );
  const set = (id: string, on: boolean) => {
    const rest = read(key).filter((x) => x !== id);
    writeKept(key, on ? [id, ...rest] : rest);
    listeners.forEach((l) => l());
  };
  return { ids, set };
}
