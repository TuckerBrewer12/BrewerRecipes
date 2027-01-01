import type { Metadata } from "next";
import { notFound } from "next/navigation";

import type { Line } from "@/components/recipe/amounts";
import { CookMode } from "@/components/recipe/cook-mode";
import { requireMember } from "@/lib/auth";
import { makesWhat } from "@/lib/recipe/facts";
import { getRecipe } from "@/lib/recipe/get";
import { amountOf, sizeFor, sizeIn } from "@/lib/recipe/size";
import { getUnits } from "@/lib/units";

export const metadata: Metadata = { title: "Cooking" };

export default async function CookPage(props: PageProps<"/cook/[id]">) {
  await requireMember();
  const [{ id }, query, units] = await Promise.all([props.params, props.searchParams, getUnits()]);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.steps.length === 0) notFound();

  const { people } = makesWhat(recipe.makes);
  const size = sizeFor(people, sizeIn(people, query));
  const lines = new Map(
    recipe.ingredients.map((i): [string, Line] => [i.id, { id: i.id, name: [i.brand, i.name].filter(Boolean).join(" "), note: i.note, ...amountOf(i, size.scale, units), buy: null }]),
  );

  return (
    <CookMode
      recipeId={recipe.id}
      title={recipe.title}
      photo={recipe.photoUrl}
      hasPhoto={recipe.hasDishPhoto}
      size={size.query}
      sizeText={size.text}
      ingredients={[...lines.values()]}
      steps={recipe.steps.map((s) => ({ id: s.id, text: s.text, needs: s.ingredientIds.flatMap((i) => lines.get(i) ?? []) }))}
    />
  );
}
