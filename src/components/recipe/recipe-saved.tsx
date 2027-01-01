"use client";

import Link from "next/link";
import { useEffect } from "react";

import { BackToMeal } from "@/components/feed/back-to-meal";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function RecipeSaved({ id, title, again, onAgain }: { id: string; title: string; again: string; onAgain: () => void }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="flex flex-col items-start gap-[1.25em]">
      <Alert kind="success" title="Recipe saved">
        {title} is in the library for everyone to see.
      </Alert>
      <BackToMeal />
      <div className="flex w-full flex-col gap-[0.5em] sm:flex-row">
        <Button asChild>
          <Link href={`/recipes/${id}`}>See the recipe</Link>
        </Button>
        <Button type="button" variant="outline" onClick={onAgain}>
          {again}
        </Button>
      </div>
    </div>
  );
}
