"use client";

import { useEffect } from "react";

import { BackToMeal } from "@/components/feed/back-to-meal";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function RecipeSaved({ title, again, onAgain }: { title: string; again: string; onAgain: () => void }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="flex flex-col items-start gap-[1.25em]">
      <Alert kind="success" title="Recipe saved">
        {title} is in the library for everyone to see.
      </Alert>
      <BackToMeal />
      <Button type="button" onClick={onAgain}>
        {again}
      </Button>
    </div>
  );
}
