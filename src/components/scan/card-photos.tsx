"use client";

import { useState } from "react";
import { ZoomInIcon, ZoomOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ZOOMS = [1, 1.75, 3];

/** The photos of the card, one at a time, close enough to read. */
export function CardPhotos({ urls }: { urls: string[] }) {
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState(0);
  return (
    <div className="flex min-w-0 flex-col gap-[0.5em]">
      <div tabIndex={0} role="group" aria-label="Photo of the card" className="focus-outline aspect-4/3 overflow-auto rounded-xl border border-input bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urls[at]} alt={`Photo ${at + 1} of the card`} className="block max-w-none" style={{ width: `${ZOOMS[zoom] * 100}%` }} />
      </div>
      <div className="flex flex-wrap gap-[0.5em] *:flex-auto">
        <Button type="button" variant="outline" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
          <ZoomOutIcon aria-hidden />
          Zoom out
        </Button>
        <Button type="button" variant="outline" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
          <ZoomInIcon aria-hidden />
          Zoom in
        </Button>
      </div>
      {urls.length > 1 && (
        <div className="grid grid-cols-3 gap-[0.5em]">
          {urls.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={i === at}
              className={cn("focus-outline aspect-4/3 cursor-pointer overflow-hidden rounded-md", i === at ? "border-3 border-primary" : "border border-input")}
              onClick={() => setAt(i)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
