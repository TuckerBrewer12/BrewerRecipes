import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { NewRecipe } from "@/components/recipe/new-recipe";
import { requireMember } from "@/lib/auth";
import { hasKey } from "@/lib/keys";
import { listPeople } from "@/lib/queries";

export const metadata: Metadata = { title: "Add a recipe" };

export default async function NewRecipePage(props: PageProps<"/recipes/new">) {
  const me = await requireMember();
  const { mode } = await props.searchParams;
  if (mode === "scan") redirect("/recipes/scan");
  const initialMode = mode === "voice" && (await hasKey("OPENAI_API_KEY")) ? mode : "type";
  const people = await listPeople();

  return (
    <main className="page">
      <NewRecipe initialMode={initialMode} people={people.map((p) => p.name)} me={me.name} storageKey={`new-recipe:${me.id}`} />
    </main>
  );
}
