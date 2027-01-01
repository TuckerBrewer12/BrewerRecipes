"use client";

import { useState } from "react";
import { PlusIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DashedButton } from "@/components/ui/dashed-button";
import { cn } from "@/lib/utils";

const ZOOMS = [1, 1.75, 3];

/** Photos of a recipe, one at a time, close enough to read. With `onAdd`, one more can be added. */
function PhotoViewer({ urls, onAdd, adding }: { urls: string[]; onAdd?: () => void; adding?: boolean }) {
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
      {(urls.length > 1 || onAdd) && (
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
          {onAdd && (
            <DashedButton className="aspect-4/3 flex-col gap-[0.1em] px-0" disabled={adding} onClick={onAdd}>
              <PlusIcon aria-hidden />
              Add photo
            </DashedButton>
          )}
        </div>
      )}
    </div>
  );
}

/** Small pictures of the chosen photos. With `onRemove`, each has a button that takes it out. `square` is for meals, and can end with an Add photo button. */
function PhotoGrid({
  photos,
  onRemove,
  square = false,
  onAdd,
}: {
  photos: { id: string; url: string }[];
  onRemove?: (id: string) => void;
  square?: boolean;
  onAdd?: () => void;
}) {
  return (
    <ul className={cn("grid grid-cols-3 items-start gap-[0.6em]", !square && "sm:grid-cols-4")}>
      {photos.map((p, i) => (
        <li key={p.id} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.url} alt={`Photo ${i + 1}`} className={cn("w-full rounded-md bg-muted object-cover", square ? "aspect-square" : "aspect-3/4")} />
          {onRemove && (
            <button
              type="button"
              aria-label={`Remove photo ${i + 1}`}
              className="focus-outline absolute top-0 right-0 flex size-[48px] cursor-pointer items-center justify-center rounded-md"
              onClick={() => onRemove(p.id)}
            >
              <span className="flex size-[32px] items-center justify-center rounded-md border border-input bg-background">
                <XIcon aria-hidden className="size-[18px]" />
              </span>
            </button>
          )}
        </li>
      ))}
      {onAdd && (
        <li>
          <DashedButton className="aspect-square w-full flex-col px-0" onClick={onAdd}>
            <PlusIcon aria-hidden />
            Add photo
          </DashedButton>
        </li>
      )}
    </ul>
  );
}

export { PhotoGrid, PhotoViewer };
