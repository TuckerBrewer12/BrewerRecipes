import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AddDishPhoto } from "@/components/recipe/add-dish-photo";
import { RecipeEditor } from "@/components/recipe/editor";
import { requireMember } from "@/lib/auth";
import { recipeToDraft } from "@/lib/models";
import { listPeople } from "@/lib/queries";
import { getRecipe } from "@/lib/recipe/get";

export const metadata: Metadata = { title: "Change recipe" };

export default async function EditRecipePage(props: PageProps<"/recipes/[id]/edit">) {
  const me = await requireMember();
  const { id } = await props.params;
  const [recipe, people] = await Promise.all([getRecipe(id), listPeople()]);
  if (!recipe) notFound();
  return (
    <main className="page">
      <RecipeEditor
        title="Change recipe"
        initial={recipeToDraft(recipe)}
        editing={{ id, openedAt: recipe.updatedAt }}
        people={people.map((p) => p.name)}
        canDelete={recipe.uploader.id === me.id}
        cancelHref={`/recipes/${id}`}
        photo={<AddDishPhoto recipeId={id} hasPhoto={recipe.hasDishPhoto} />}
      />
    </main>
  );
}
