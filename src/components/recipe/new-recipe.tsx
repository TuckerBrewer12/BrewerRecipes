"use client";

import Link from "next/link";
import { useState } from "react";
import { CameraIcon } from "lucide-react";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { Button } from "@/components/ui/button";
import { emptyDraft } from "@/lib/models";

export function NewRecipe({ people }: { people: string[] }) {
  const [blank, setBlank] = useState(() => emptyDraft());
  const [saved, setSaved] = useState<{ id: string; title: string }>();

  if (saved) {
    return (
      <RecipeSaved
        {...saved}
        again="Add another recipe"
        onAgain={() => {
          setBlank(emptyDraft());
          setSaved(undefined);
        }}
      />
    );
  }
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-[-0.015em]">Add a recipe</h1>
      <Button asChild variant="outline" className="my-[1.25em] max-sm:w-full">
        <Link href="/recipes/new/scan">
          <CameraIcon aria-hidden />
          Scan photos
        </Link>
      </Button>
      <RecipeForm initial={blank} people={people} onSaved={(title, id) => setSaved({ id, title })} />
    </>
  );
}
