"use client";

import { useEffect } from "react";

/**
 * Holds the alert at the top of the recipe page for what someone just did there, such as saving an edit.
 * They arrive with `?just=edited`. It comes off the address, so reloading or sharing the page doesn't say it again.
 */
export function JustDone({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  return <div className="pt-1.5 sm:pt-0 sm:pb-[1.25em] print:hidden">{children}</div>;
}
