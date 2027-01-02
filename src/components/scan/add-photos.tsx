"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CameraIcon, ImageIcon } from "lucide-react";

import type { Photo } from "@/components/scan/use-photos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DropBox, PhotoDrop } from "@/components/ui/photo-drop";
import { PhotoGrid } from "@/components/ui/photos";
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

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (files.length) void open(files);
  }

  async function open(files: File[]) {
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

      {some && <PhotoGrid photos={photos} onRemove={onRemove} />}
      {opening && <Working>Opening your photos</Working>}
      {problem && <Alert kind="warning" title={problem} />}

      <PhotoDrop disabled={opening || full} onDrop={(files) => void open(files)} />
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
            <DropBox>
              <Button type="button" variant="outline" disabled={opening} onClick={() => library.current?.click()}>
                <ImageIcon aria-hidden />
                {some ? "Choose more photos" : "Choose photos"}
              </Button>
            </DropBox>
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
