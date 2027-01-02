"use client";

import { useSyncExternalStore } from "react";

import { when } from "@/lib/when";

const never = () => () => {};

/** When something happened, by the reader's own clock. The server doesn't know their time zone, so it starts with California's. */
export function When({ at }: { at: string }) {
  const text = useSyncExternalStore(
    never,
    () => when(at, new Date()),
    () => when(at, new Date(), "America/Los_Angeles"),
  );
  return (
    <time dateTime={at} suppressHydrationWarning>
      {text}
    </time>
  );
}
