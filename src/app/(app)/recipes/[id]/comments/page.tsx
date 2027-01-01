import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Back, Heading } from "@/components/back";
import { DeleteComment, WriteComment } from "@/components/recipe/recipe-comment-form";
import { requireMember } from "@/lib/auth";
import { getRecipe } from "@/lib/recipe/get";

export const metadata: Metadata = { title: "Family comments" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: iso.length === 10 ? "UTC" : "America/Chicago" });

export default async function CommentsPage(props: PageProps<"/recipes/[id]/comments">) {
  const me = await requireMember();
  const { id } = await props.params;
  const recipe = await getRecipe(id);
  if (!recipe) notFound();
  const all = [
    ...recipe.comments.map((c) => ({ id: c.id, who: c.author, when: c.createdAt, text: c.body, made: false })),
    ...recipe.cookNotes.map((c) => ({ id: c.id, who: c.member, when: c.cookedOn, text: c.note, made: true })),
  ].sort((a, b) => b.when.localeCompare(a.when));
  return (
    <main className="page gap-6">
      <Back href={`/recipes/${id}`}>Back to the recipe</Back>
      <Heading sub={`On ${recipe.title}`}>Family comments</Heading>
      {all.length === 0 ? (
        <p className="text-muted-foreground">Nobody has written one yet.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {all.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-6 first:pt-0">
              <p className="font-bold">{c.who.name}</p>
              <p className="text-[1rem] text-muted-foreground">
                {c.made ? "Made it on " : ""}
                {day(c.when)}
              </p>
              <p className="mt-1 whitespace-pre-line">{c.text}</p>
              {!c.made && c.who.id === me.id && <DeleteComment recipeId={id} commentId={c.id} />}
            </li>
          ))}
        </ul>
      )}
      <WriteComment recipeId={id} />
    </main>
  );
}
