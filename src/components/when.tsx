"use client";

import { useSyncExternalStore } from "react";

import { when } from "@/lib/when";

const never = () => () => {};

/** When something happened, by the reader's own clock. The server doesn't know their time zone, so it starts with California's. `weekday` is for lists of days: "Sunday, Nov 15". */
export function When({ at, weekday }: { at: string; weekday?: boolean }) {
  const text = useSyncExternalStore(
    never,
    () => when(at, new Date(), { weekday }),
    () => when(at, new Date(), { weekday, timeZone: "America/Los_Angeles" }),
  );
  return (
    <time dateTime={at} suppressHydrationWarning>
      {text}
    </time>
  );
}
