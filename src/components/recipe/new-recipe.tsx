"use client";

import Link from "next/link";
import { useState } from "react";
import { CameraIcon, MicIcon } from "lucide-react";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { Button } from "@/components/ui/button";
import { emptyDraft } from "@/lib/models";

export function NewRecipe({ people, aloud }: { people: string[]; aloud: boolean }) {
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
      <div className="my-[1.25em] flex flex-col gap-[0.5em] sm:flex-row">
        <Button asChild variant="outline">
          <Link href="/recipes/new/scan">
            <CameraIcon aria-hidden />
            Scan photos
          </Link>
        </Button>
        {aloud && (
          <Button asChild variant="outline">
            <Link href="/recipes/new/aloud">
              <MicIcon aria-hidden />
              Read it aloud
            </Link>
          </Button>
        )}
      </div>
      <RecipeForm initial={blank} people={people} onSaved={(title, id) => setSaved({ id, title })} />
    </>
  );
}
