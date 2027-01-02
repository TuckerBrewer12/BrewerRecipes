"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlusIcon } from "lucide-react";

import { DashedOutline } from "@/components/ui/dashed-button";

/** Takes photos dropped anywhere on the page, so one that misses the box doesn't open in place of the page. */
function PhotoDrop({ onDrop, disabled = false }: { onDrop: (files: File[]) => void; disabled?: boolean }) {
  const [over, setOver] = useState(false);
  const now = useRef({ onDrop, disabled });

  useEffect(() => {
    now.current = { onDrop, disabled };
  });

  useEffect(() => {
    const drag = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = now.current.disabled ? "none" : "copy";
      setOver(!now.current.disabled);
    };
    const leave = (e: DragEvent) => e.relatedTarget === null && setOver(false);
    const drop = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      setOver(false);
      const files = [...e.dataTransfer.files];
      if (files.length && !now.current.disabled) now.current.onDrop(files);
    };
    window.addEventListener("dragenter", drag);
    window.addEventListener("dragover", drag);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    return () => {
      window.removeEventListener("dragenter", drag);
      window.removeEventListener("dragover", drag);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
    };
  }, []);

  if (!over) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 bg-background/90 p-5">
      <div className="relative flex size-full flex-col items-center justify-center gap-[0.5em] text-xl font-semibold text-primary">
        <DashedOutline />
        <ImagePlusIcon aria-hidden className="size-[2em]" />
        Drop photos here
      </div>
    </div>
  );
}

/** Shows that photos can be dropped, around the button that chooses them. On a phone it is only the button. */
function DropBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="contents pointer-fine:relative pointer-fine:flex pointer-fine:flex-col pointer-fine:items-center pointer-fine:gap-[0.75em] pointer-fine:px-[1em] pointer-fine:py-[2.5em]">
      <div className="hidden flex-col items-center gap-[0.5em] font-medium text-muted-foreground pointer-fine:flex">
        <DashedOutline />
        <ImagePlusIcon aria-hidden className="size-[2em]" />
        Drop photos here
      </div>
      {children}
    </div>
  );
}

export { DropBox, PhotoDrop };
