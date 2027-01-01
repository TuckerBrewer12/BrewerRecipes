"use client";

import { useRouter } from "next/navigation";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { Alert } from "@/components/ui/alert";
import type { RecipeDraft } from "@/lib/models";

/** `original` is what the copy links back to, such as "Mom’s Tortilla Soup". */
export function CopyRecipe({ id, original, initial, people }: { id: string; original: string; initial: RecipeDraft; people: string[] }) {
  const router = useRouter();
  return (
    <RecipeForm
      heading="Make a copy"
      copyOf={id}
      initial={initial}
      people={people}
      notice={
        <Alert title="This is your own copy">
          Change anything you like. The original stays as it is, and yours links back to {original}.
        </Alert>
      }
      onSaved={(_, copy) => router.push(`/recipes/${copy}?just=copied`)}
    />
  );
}
