import type { Metadata } from "next";

import { Breadcrumb } from "@/components/breadcrumb";
import { NewRecipe } from "@/components/recipe/new-recipe";
import { peopleNames } from "@/lib/people";
import { requireMember } from "@/lib/sign-in/current-member";
import { canReadAloud } from "@/lib/voice";

export const metadata: Metadata = { title: "Add a recipe" };

export default async function NewRecipePage() {
  await requireMember();
  const [people, aloud] = await Promise.all([peopleNames(), canReadAloud()]);
  return (
    <div className="mx-auto max-w-[760px]">
      <Breadcrumb here="New recipe" />
      <NewRecipe people={people} aloud={aloud} />
    </div>
  );
}
