"use client";

import { useState } from "react";
import { UtensilsIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** A photo that tries again on its own if it does not load, then shows a plain picture instead. */
export function Photo({ src, alt = "", className, eager }: { src: string | null; alt?: string; className?: string; eager?: boolean }) {
  const [tries, setTries] = useState(0);
  if (!src || tries > 3)
    return (
      <div className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}>
        <UtensilsIcon aria-hidden className="size-8" />
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={tries}
      src={tries ? `${src}${src.includes("?") ? "&" : "?"}again=${tries}` : src}
      alt={alt}
      className={cn("bg-muted object-cover", className)}
      loading={eager ? "eager" : "lazy"}
      onError={() => setTimeout(() => setTries((t) => t + 1), 800 * (tries + 1))}
    />
  );
}
