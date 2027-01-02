"use client";

import { useRouter } from "next/navigation";

import { RecipeForm } from "@/components/recipe/recipe-form";
import type { RecipeDraft } from "@/lib/models";

export function CopyRecipe({ id, initial, people }: { id: string; initial: RecipeDraft; people: string[] }) {
  const router = useRouter();
  return (
    <RecipeForm
      heading="Make a copy"
      copyOf={id}
      initial={initial}
      people={people}
      onSaved={(copy) => router.push(`/recipes/${copy}?just=copied`)}
    />
  );
}
