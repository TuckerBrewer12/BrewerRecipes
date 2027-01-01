import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Breadcrumb } from "@/components/breadcrumb";
import { CopyRecipe } from "@/components/recipe/copy-recipe";
import { copyToDraft } from "@/lib/models";
import { peopleNames, personName } from "@/lib/people";
import { getRecipe } from "@/lib/recipe/get";
import { requireMember } from "@/lib/sign-in/current-member";
import { possessive } from "@/lib/utils";

export const metadata: Metadata = { title: "Make a copy" };

export default async function CopyRecipePage({ params }: PageProps<"/recipes/[id]/copy">) {
  const me = await requireMember();
  const { id } = await params;
  const [recipe, people, myName] = await Promise.all([getRecipe(id), peopleNames(), personName(me)]);
  if (!recipe) notFound();
  return (
    <div className="mx-auto max-w-[760px]">
      <Breadcrumb here={recipe.title} />
      <CopyRecipe
        id={id}
        original={[recipe.owner && possessive(recipe.owner.name), recipe.title].filter(Boolean).join(" ")}
        initial={copyToDraft(recipe, myName)}
        people={people}
      />
    </div>
  );
}
