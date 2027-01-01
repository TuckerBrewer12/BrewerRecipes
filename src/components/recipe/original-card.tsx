"use client";

import { useState } from "react";
import { ExternalLinkIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const ZOOMS = [100, 150, 200, 300];

/** The photographed card, kept with the recipe. Opens large enough to read the handwriting. */
export function OriginalCard({ title, photos }: { title: string; photos: string[] }) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState(0);
  const [zoom, setZoom] = useState(0);
  const name = (i: number) => (photos.length === 1 ? "Card" : photos.length === 2 ? ["Front", "Back"][i] : `Page ${i + 1}`);

  return (
    <section className="border-t pt-[1.5em]">
      <h2 className="mb-[0.75em] text-lg leading-[1.3] font-semibold">Original card</h2>
      <div className="grid grid-cols-2 gap-[0.5em]">
        {photos.map((url, i) => (
          <button
            key={url}
            type="button"
            aria-label={`View original card, ${name(i).toLowerCase()}`}
            onClick={() => {
              setSide(i);
              setZoom(0);
              setOpen(true);
            }}
            className="focus-outline cursor-pointer overflow-hidden rounded-md border border-input text-sm font-medium"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="aspect-[4/3] w-full bg-muted object-cover" />
            <span className="block py-[0.35em]">{name(i)}</span>
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Original card" description={title} className="max-w-[56em]">
          <div className="min-h-[30dvh] overflow-auto bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos[side]} alt={`${title}, ${name(side).toLowerCase()} of the card`} className="max-w-none" style={{ width: `${ZOOMS[zoom]}%` }} />
          </div>
          {photos.length > 1 && (
            <Tabs value={String(side)} onValueChange={(v) => setSide(Number(v))}>
              <TabsList aria-label="Side of the card" className="w-full">
                {photos.map((url, i) => (
                  <TabsTrigger key={url} value={String(i)}>
                    {name(i)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          )}
          <div className="grid grid-cols-2 gap-[0.5em] sm:flex">
            <Button type="button" variant="outline" className="px-[0.5em]" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
              <ZoomOutIcon aria-hidden />
              Zoom out
            </Button>
            <Button type="button" variant="outline" className="px-[0.5em]" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}>
              <ZoomInIcon aria-hidden />
              Zoom in
            </Button>
            <Button asChild variant="outline" className="px-[0.5em]">
              <a href={photos[side]} target="_blank" rel="noreferrer">
                <ExternalLinkIcon aria-hidden />
                Open photo
              </a>
            </Button>
            <DialogClose asChild>
              <Button type="button" className="sm:ml-auto">
                Close
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
