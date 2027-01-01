import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { Breadcrumb } from "@/components/breadcrumb";
import { EditRecipe } from "@/components/recipe/edit-recipe";
import { recipeToDraft } from "@/lib/models";
import { peopleNames } from "@/lib/people";
import { getRecipe } from "@/lib/recipe/get";
import { mayChange } from "@/lib/recipe/remove";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Edit recipe" };

export default async function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  const me = await requireMember();
  const { id } = await params;
  const [recipe, people] = await Promise.all([getRecipe(id), peopleNames()]);
  if (!recipe) notFound();
  if (!mayChange(recipe, me)) redirect(`/recipes/${id}`);
  const cards = recipe.originals.map((o) => o.url);
  return (
    <div className={cards.length ? undefined : "mx-auto max-w-[760px]"}>
      <Breadcrumb here={recipe.title} />
      <EditRecipe editing={{ id, openedAt: recipe.updatedAt }} initial={recipeToDraft(recipe)} people={people} cards={cards} />
    </div>
  );
}
