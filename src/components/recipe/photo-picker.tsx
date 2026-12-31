"use client";

import { useEffect, useRef, useState } from "react";
import { CameraIcon, ImagePlusIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { resizeImage } from "@/lib/resize-image";
import { MAX_PHOTO_BYTES, MAX_PHOTOS, PHOTO_TYPES } from "@/lib/scan";

export type Photo = { id: string; file: File; url: string; path?: string };

export function usePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  async function add(files: File[]): Promise<string | null> {
    const resized = await Promise.all(files.map((f) => resizeImage(f)));
    const usable = resized.filter((f) => PHOTO_TYPES[f.type] && f.size <= MAX_PHOTO_BYTES);
    const room = MAX_PHOTOS - photos.length;
    const added = usable.slice(0, room).map((file) => {
      const url = URL.createObjectURL(file);
      urls.current.add(url);
      return { id: crypto.randomUUID(), file, url };
    });
    setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
    if (usable.length < files.length) return "Some of those couldn’t be opened. Try a JPEG or PNG photo.";
    if (usable.length > room) return `Only ${MAX_PHOTOS} photos fit in one recipe, so the rest were left out.`;
    return null;
  }

  function remove(id: string) {
    setPhotos((current) => current.filter((p) => p.id !== id));
  }

  async function upload(): Promise<string[]> {
    const done = await Promise.all(
      photos.map(async (p) => {
        if (p.path) return p;
        const body = new FormData();
        body.append("photo", p.file);
        const res = await fetch("/api/scan/photo", { method: "POST", body }).catch(() => null);
        const json = await res?.json().catch(() => null);
        if (!res?.ok || !json?.path) return p;
        return { ...p, path: json.path as string };
      }),
    );
    setPhotos((current) => current.map((p) => done.find((d) => d.id === p.id) ?? p));
    const paths = done.flatMap((p) => (p.path ? [p.path] : []));
    if (paths.length < photos.length) throw new Error("Couldn’t upload the photos. Check the connection and try again.");
    return paths;
  }

  return { photos, add, remove, upload };
}

export function PhotoPicker({
  photos,
  disabled,
  onAdd,
  onRemove,
  children,
}: {
  photos: Photo[];
  disabled: boolean;
  onAdd: (files: File[]) => void;
  onRemove: (id: string) => void;
  children?: React.ReactNode;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const full = photos.length >= MAX_PHOTOS;

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (files.length) onAdd(files);
  };

  return (
    <>
      <input ref={cameraInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={pick} />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
        {photos.map((p, i) => (
          <div key={p.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-md border object-cover" />
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              aria-label={`Remove photo ${i + 1}`}
              className="absolute top-1 right-1"
              disabled={disabled}
              onClick={() => onRemove(p.id)}
            >
              <XIcon />
            </Button>
          </div>
        ))}
        {!full && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInput.current?.click()}
            className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-zinc-300 text-sm text-muted-foreground hover:text-foreground disabled:opacity-50"
          >
            <ImagePlusIcon className="size-5" />
            {photos.length ? "Add another" : "Choose photos"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={disabled || full} onClick={() => cameraInput.current?.click()}>
          <CameraIcon />
          Take a photo
        </Button>
        {children}
      </div>
    </>
  );
}
