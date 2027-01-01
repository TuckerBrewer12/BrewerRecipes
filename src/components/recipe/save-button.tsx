"use client";

import { useState } from "react";
import { HeartIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSaved } from "@/lib/saved";

export function SaveButton({ recipeId, memberId }: { recipeId: string; memberId: string }) {
  const { ids, set } = useSaved(memberId);
  const [tookOff, setTookOff] = useState(false);
  const on = ids?.includes(recipeId) ?? false;
  const change = (v: boolean) => {
    set(recipeId, v);
    setTookOff(!v);
  };
  return (
    <>
      <Button type="button" variant="white" aria-pressed={on} onClick={() => change(!on)}>
        <HeartIcon className={on ? "fill-primary text-primary" : ""} />
        {on ? "Saved" : "Save"}
      </Button>
      {tookOff && (
        <div role="status" className="fixed inset-x-6 bottom-36 z-50 mx-auto flex max-w-[552px] items-center justify-between gap-3 rounded-[20px] bg-foreground py-3 pr-4 pl-4 text-background">
          Taken off Saved
          <button type="button" onClick={() => change(true)} className="min-h-14 cursor-pointer rounded-full bg-background px-5 font-bold text-foreground">
            Put back
          </button>
        </div>
      )}
    </>
  );
}
