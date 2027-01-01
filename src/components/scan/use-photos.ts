"use client";

import { useEffect, useRef, useState } from "react";

import { MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/photo-limits";
import { resizeImage } from "@/lib/resize-image";

export type Photo = { id: string; blob: Blob; url: string; path?: string };

export function usePhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  /** Says what went wrong, if anything did. */
  async function add(files: File[]): Promise<string | undefined> {
    const room = MAX_PHOTOS - photos.length;
    const added: Photo[] = [];
    // One at a time, because opening several full-size photos at once can crash a phone's browser.
    for (const file of files.slice(0, room)) {
      const blob = await resizeImage(file);
      if (!blob || blob.size > MAX_PHOTO_BYTES) continue;
      const url = URL.createObjectURL(blob);
      urls.current.add(url);
      added.push({ id: crypto.randomUUID(), blob, url });
    }
    setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));
    if (added.length < Math.min(files.length, room)) return "Some of those couldn’t be opened. Try a JPEG or PNG photo.";
    if (files.length > room) return `One recipe can have ${MAX_PHOTOS} photos, so the rest were left out.`;
  }

  const remove = (id: string) => setPhotos((current) => current.filter((p) => p.id !== id));
  const clear = () => setPhotos([]);

  /** Sends the photos that haven't been sent yet, and gives every path. Throws if one doesn't make it. */
  async function upload(signal: AbortSignal): Promise<string[]> {
    const sent = await Promise.all(
      photos.map(async (photo) => {
        if (photo.path) return photo;
        const body = new FormData();
        body.append("photo", photo.blob);
        const res = await fetch("/api/scan/photo", { method: "POST", body, signal }).catch(() => null);
        const kept = res?.ok ? await res.json().catch(() => null) : null;
        return kept?.path ? { ...photo, path: kept.path as string } : photo;
      }),
    );
    setPhotos((current) => current.map((p) => sent.find((s) => s.id === p.id) ?? p));
    return sent.map((p) => {
      if (!p.path) throw new Error("a photo was not sent");
      return p.path;
    });
  }

  return { photos, add, remove, clear, upload };
}
