import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRightIcon } from "lucide-react";

import { RecipeEditor } from "@/components/recipe/editor";
import { requireMember } from "@/lib/auth";
import { getRecipe, listPeople } from "@/lib/queries";
import { recipeToDraft } from "@/lib/models";

export const metadata: Metadata = { title: "Edit recipe" };

export default async function EditRecipePage(props: PageProps<"/recipes/[id]/edit">) {
  const me = await requireMember();
  const { id } = await props.params;
  const [recipe, people] = await Promise.all([getRecipe(id), listPeople()]);
  if (!recipe) notFound();

  return (
    <main className="mx-auto max-w-3xl px-[16px] pt-6 pb-16 sm:px-6 sm:pt-7">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/recipes" className="hover:text-foreground">
          Recipes
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <Link href={`/recipes/${id}`} className="hover:text-foreground">
          {recipe.title}
        </Link>
      </nav>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Edit recipe</h1>
      <RecipeEditor
        initial={recipeToDraft(recipe)}
        editing={{ id, openedAt: recipe.updatedAt }}
        people={people.map((p) => p.name)}
        canDelete={recipe.uploader.id === me.id}
        cancelHref={`/recipes/${id}`}
      />
    </main>
  );
}
