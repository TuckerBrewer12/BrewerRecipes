"use server";

import { revalidatePath } from "next/cache";

import type { RecipeDraft } from "@/lib/models";
import { submitRecipe, type Submitted } from "@/lib/recipe/submit";
import { requireMember } from "@/lib/sign-in/current-member";

export async function saveNewRecipe(draft: RecipeDraft): Promise<Submitted> {
  const me = await requireMember();
  const result = await submitRecipe(draft, me.id);
  if (result.id) revalidatePath("/recipes");
  return result;
}
