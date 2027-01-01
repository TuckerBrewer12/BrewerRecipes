"use client";

import { useEffect, useRef, useState } from "react";

import { MAX_PHOTO_BYTES, MAX_PHOTOS } from "@/lib/photo-limits";
import { resizeImage } from "@/lib/resize-image";

/** A photo has a `blob` if it was chosen here, and a `path` once the site has it. */
export type Photo = { id: string; blob?: Blob; url: string; path?: string };

/** What the photos are of, where to send them, and how big to keep them. */
type Use = { what: "recipe" | "post"; sendTo: string; maxSide: number };
const SCAN: Use = { what: "recipe", sendTo: "/api/scan/photo", maxSide: 2400 };
export const MEAL: Use = { what: "post", sendTo: "/api/posts/photo", maxSide: 1600 };

/** XMLHttpRequest, because fetch can't say how much has been sent. `onSent` gets a number from 0 to 1. */
function send(photo: Photo, sendTo: string, signal?: AbortSignal, onSent?: (part: number) => void): Promise<Photo> {
  const { blob } = photo;
  if (photo.path || !blob || signal?.aborted) return Promise.resolve(photo);
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    const stop = () => request.abort();
    request.open("POST", sendTo);
    request.responseType = "json";
    request.upload.onprogress = (e) => e.lengthComputable && onSent?.(e.loaded / e.total);
    request.onloadend = () => {
      signal?.removeEventListener("abort", stop);
      const path = request.status === 200 ? request.response?.path : undefined;
      resolve(path ? { ...photo, path } : photo);
    };
    signal?.addEventListener("abort", stop);
    const body = new FormData();
    body.append("photo", blob);
    request.send(body);
  });
}

export function usePhotos({ what, sendTo, maxSide }: Use = SCAN, kept: Photo[] = []) {
  const [photos, setPhotos] = useState<Photo[]>(kept);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  async function open(files: File[]): Promise<{ opened: Photo[]; problem?: string }> {
    const room = MAX_PHOTOS - photos.length;
    const opened: Photo[] = [];
    // One at a time, because opening several full-size photos at once can crash a phone's browser.
    for (const file of files.slice(0, room)) {
      const blob = await resizeImage(file, maxSide);
      if (!blob || blob.size > MAX_PHOTO_BYTES) continue;
      const url = URL.createObjectURL(blob);
      urls.current.add(url);
      opened.push({ id: crypto.randomUUID(), blob, url });
    }
    if (opened.length < Math.min(files.length, room)) return { opened, problem: "Some of those couldn’t be opened. Try a JPEG or PNG photo." };
    if (files.length > room) return { opened, problem: `One ${what} can have ${MAX_PHOTOS} photos, so the rest were left out.` };
    return { opened };
  }

  const append = (added: Photo[]) => setPhotos((current) => [...current, ...added].slice(0, MAX_PHOTOS));

  /** Says what went wrong, if anything did. */
  async function add(files: File[]): Promise<string | undefined> {
    const { opened, problem } = await open(files);
    append(opened);
    return problem;
  }

  /** Adds photos and sends them straight away, for a recipe that has already been read. */
  async function addAndSend(files: File[]): Promise<{ added: number; problem?: string }> {
    const { opened, problem } = await open(files);
    const sent = (await Promise.all(opened.map((p) => send(p, sendTo)))).filter((p) => p.path);
    append(sent);
    if (sent.length < opened.length) return { added: sent.length, problem: "We couldn’t send that photo. Check your connection and add it again." };
    return { added: sent.length, problem };
  }

  const remove = (id: string) => setPhotos((current) => current.filter((p) => p.id !== id));
  const clear = () => setPhotos([]);

  /** Puts back photos that were set aside. A link to a `blob` only lasts as long as the page it was made on. */
  function restore(saved: Photo[]) {
    setPhotos(
      saved.map((p) => {
        if (!p.blob) return p;
        const url = URL.createObjectURL(p.blob);
        urls.current.add(url);
        return { ...p, url };
      }),
    );
  }

  /** Sends the photos that haven't been sent yet, and gives every path. Throws if one doesn't make it. `onSent` gets how much of each has been sent, from 0 to 1. */
  async function upload(signal: AbortSignal, onSent?: (parts: number[]) => void): Promise<string[]> {
    const parts: number[] = photos.map((p) => (p.path ? 1 : 0));
    const sent = await Promise.all(
      photos.map((p, i) =>
        send(p, sendTo, signal, (part) => {
          parts[i] = part;
          onSent?.([...parts]);
        }),
      ),
    );
    setPhotos((current) => current.map((p) => sent.find((s) => s.id === p.id) ?? p));
    return sent.map((p) => {
      if (!p.path) throw new Error("a photo was not sent");
      return p.path;
    });
  }

  return { photos, add, addAndSend, remove, clear, restore, upload };
}
