import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@fontsource-variable/familjen-grotesk/wght.css";

import { CookMode } from "@/components/recipe/cook-mode";
import { requireMember } from "@/lib/auth";
import { getRecipe } from "@/lib/queries";
import { displayAmount } from "@/lib/recipe/quantity";

export const metadata: Metadata = { title: "Cooking" };
export const viewport: Viewport = { themeColor: "#10151c" };

export default async function CookPage(props: PageProps<"/cook/[id]">) {
  await requireMember();
  const [{ id }, query] = await Promise.all([props.params, props.searchParams]);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.steps.length === 0) notFound();

  const scale = [0.5, 1, 2].find((s) => String(s) === query.scale) ?? 1;
  const units = query.units === "metric" ? "metric" : "us";
  const lines = new Map(
    recipe.ingredients.map((i) => {
      const a = displayAmount(i.quantityText, i.quantity, i.unit, scale, units);
      return [i.id, { id: i.id, text: [a.amount, a.unit, i.brand, i.name].filter(Boolean).join(" ") + (i.note ? `, ${i.note}` : "") }];
    }),
  );

  return (
    <CookMode
      recipeId={recipe.id}
      title={recipe.title}
      scaleLabel={scale === 0.5 ? "Half batch" : scale === 2 ? "Double batch" : null}
      ingredients={[...lines.values()]}
      steps={recipe.steps.map((s) => ({ id: s.id, text: s.text, needs: s.ingredientIds.flatMap((i) => lines.get(i) ?? []) }))}
    />
  );
}
