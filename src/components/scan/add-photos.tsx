"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CameraIcon, ImageIcon, XIcon } from "lucide-react";

import type { Photo } from "@/components/scan/use-photos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Working } from "@/components/ui/status";
import { MAX_PHOTOS } from "@/lib/photo-limits";

export function AddPhotos({
  photos,
  onAdd,
  onRemove,
  onDone,
}: {
  photos: Photo[];
  onAdd: (files: File[]) => Promise<string | undefined>;
  onRemove: (id: string) => void;
  onDone: () => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string>();
  const [opening, setOpening] = useState(false);
  const full = photos.length >= MAX_PHOTOS;

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setOpening(true);
    setProblem(await onAdd(files));
    setOpening(false);
  }

  const some = photos.length > 0;

  return (
    <div className="flex flex-col gap-[1.5em]">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Scan a recipe</h1>
        <p className="mt-[0.4em] text-muted-foreground">
          {!some && "Lay the card flat in good light, with all four corners showing."}
          {some && !full && "Is there more, like the back or another page? If not, tap Done."}
          {full && `That’s ${MAX_PHOTOS} photos, the most one recipe can have.`}
        </p>
      </div>

      {some && (
        <ul className="grid grid-cols-3 items-start gap-[0.6em] sm:grid-cols-4">
          {photos.map((p, i) => (
            <li key={p.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-3/4 w-full rounded-md bg-muted object-cover" />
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
            </li>
          ))}
        </ul>
      )}
      {opening && <Working>Opening your photos</Working>}
      {problem && <Alert kind="warning" title={problem} />}

      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={pick} data-testid="camera" />
      <input ref={library} type="file" accept="image/*" multiple hidden onChange={pick} data-testid="library" />
      <div className="grid grid-cols-1 gap-[0.5em]">
        {!full && (
          <>
            <Button
              type="button"
              variant={some ? "outline" : "default"}
              className="hidden pointer-coarse:inline-flex"
              disabled={opening}
              onClick={() => camera.current?.click()}
            >
              <CameraIcon aria-hidden />
              {some ? "Take another picture" : "Take a picture"}
            </Button>
            <Button type="button" variant="outline" disabled={opening} onClick={() => library.current?.click()}>
              <ImageIcon aria-hidden />
              {some ? "Choose more photos" : "Choose photos"}
            </Button>
          </>
        )}
        {some && (
          <Button type="button" className="mt-[0.75em]" disabled={opening} onClick={onDone}>
            Done
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link href="/recipes/new">Cancel</Link>
        </Button>
      </div>
    </div>
  );
}
