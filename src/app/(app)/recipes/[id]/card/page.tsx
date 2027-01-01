import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Back, Heading } from "@/components/back";
import { CardPhotos } from "@/components/recipe/card-photos";
import { requireMember } from "@/lib/auth";
import { getRecipe } from "@/lib/recipe/get";

export const metadata: Metadata = { title: "Handwritten card" };

export default async function CardPage(props: PageProps<"/recipes/[id]/card">) {
  await requireMember();
  const { id } = await props.params;
  const recipe = await getRecipe(id);
  if (!recipe) notFound();
  return (
    <main className="page">
      <Back href={`/recipes/${id}`}>Back to the recipe</Back>
      <Heading sub="The card as it was written">{recipe.title}</Heading>
      <CardPhotos title={recipe.title} urls={recipe.originals.map((o) => o.url)} />
    </main>
  );
}
