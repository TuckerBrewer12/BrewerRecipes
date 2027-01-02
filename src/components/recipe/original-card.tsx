"use client";

import { useState } from "react";
import { ExternalLinkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { PhotoViewer } from "@/components/ui/photos";

/** The photographed card, kept with the recipe. Opens large enough to read the handwriting. */
export function OriginalCard({ title, photos }: { title: string; photos: string[] }) {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState(0);
  const names = photos.length === 1 ? ["Card"] : photos.length === 2 ? ["Front", "Back"] : photos.map((_, i) => `Page ${i + 1}`);

  return (
    <section className="border-t pt-[1.5em]">
      <h2 className="mb-[0.75em] text-lg leading-[1.3] font-semibold">Original card</h2>
      <div className="grid grid-cols-2 gap-[0.5em]">
        {photos.map((url, i) => (
          <button
            key={url}
            type="button"
            aria-label={`View original card, ${names[i].toLowerCase()}`}
            onClick={() => {
              setSide(i);
              setOpen(true);
            }}
            className="focus-outline cursor-pointer overflow-hidden rounded-md border border-input text-sm font-medium"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="aspect-[4/3] w-full bg-muted object-cover" />
            <span className="block py-[0.35em]">{names[i]}</span>
          </button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Original card" description={title} className="max-w-[56em]">
          <PhotoViewer large urls={photos} names={names} start={side}>
            {(url) => (
              <div className="flex flex-auto flex-wrap gap-[0.5em] max-sm:*:flex-auto">
                <Button asChild variant="outline">
                  <a href={url} target="_blank" rel="noreferrer">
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
            )}
          </PhotoViewer>
        </DialogContent>
      </Dialog>
    </section>
  );
}
