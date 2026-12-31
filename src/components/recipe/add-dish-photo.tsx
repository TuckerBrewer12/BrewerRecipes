"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CameraIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { resizeImage } from "@/lib/resize-image";

export function AddDishPhoto({ recipeId, hasPhoto }: { recipeId: string; hasPhoto: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("recipeId", recipeId);
      body.append("image", await resizeImage(file, 1600));
      const res = await fetch("/api/dish-photo", { method: "POST", body });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error);
      router.refresh();
    } catch (e) {
      setError((e instanceof Error && e.message) || "Couldn’t save that photo. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input ref={input} type="file" accept="image/*" aria-label="Photo of the dish" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
        <CameraIcon />
        {busy ? "Saving photo…" : hasPhoto ? "New photo" : "Add photo"}
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
