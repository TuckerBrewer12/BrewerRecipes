"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { CameraIcon } from "lucide-react";

import { undoCook } from "@/app/actions/cook-log";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { RecipeRef } from "@/lib/models";

/** Shown at the top of a recipe right after "I made this". Undoing reads the page again, and by then the address no longer asks for this. */
export function CookAdded({ cookId, recipe, times }: { cookId: string; recipe: RecipeRef; times: number }) {
  const [failed, setFailed] = useState(false);
  const [undoing, startTransition] = useTransition();

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [cookId]);

  const undo = () =>
    startTransition(async () => {
      const { ok } = await undoCook(cookId).catch(() => ({ ok: false }));
      setFailed(!ok);
    });

  return (
    <div ref={box} tabIndex={-1} className="flex flex-col gap-[0.75em] outline-none">
      <Alert kind="success" title="Added to the cook log">
        <p>
          {times === 1 ? "That’s the first time for" : `That’s ${times} times for`} {recipe.title}.
        </p>
        <div className="mt-[0.75em] flex flex-wrap gap-[0.5em]">
          <Button asChild variant="outline">
            <Link href={`/share?recipe=${recipe.id}`}>
              <CameraIcon aria-hidden />
              Share a photo
            </Link>
          </Button>
          <Button variant="ghost" disabled={undoing} onClick={undo}>
            {undoing ? "Undoing" : "Undo"}
          </Button>
        </div>
      </Alert>
      {failed && <Alert kind="error" title="We couldn’t undo that. Try again." />}
    </div>
  );
}
