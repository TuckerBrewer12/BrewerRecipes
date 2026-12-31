import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRightIcon, ImageIcon } from "lucide-react";

import { AddDishPhoto } from "@/components/recipe/add-dish-photo";
import { MadeThis } from "@/components/recipe/made-this";
import { OriginalCards } from "@/components/recipe/original-cards";
import { RecipeActions } from "@/components/recipe/recipe-actions";
import { RecipeCommentForm } from "@/components/recipe/recipe-comment-form";
import { RecipeView } from "@/components/recipe/recipe-view";
import { Avatar } from "@/components/ui/avatar";
import { requireMember } from "@/lib/auth";
import { getRecipe } from "@/lib/queries";
import { initials, possessive, relativeTime, shortDate } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const recipe = await getRecipe(id);
  return { title: recipe?.title ?? "Recipe" };
}

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-lg font-semibold">{children}</h2>;
}

export default async function RecipePage(props: PageProps<"/recipes/[id]">) {
  await requireMember();
  const { id } = await props.params;
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  const byline = [
    `Added by ${recipe.uploader.name}`,
    recipe.editor && recipe.updatedAt !== recipe.createdAt ? `Edited by ${recipe.editor.name}, ${shortDate(recipe.updatedAt)}` : null,
    recipe.source ? `From ${recipe.source}` : null,
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-[58rem] px-[16px] pt-6 pb-16 sm:px-6 sm:pt-7">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-muted-foreground print:hidden">
        <Link href="/recipes" className="hover:text-foreground">
          Recipes
        </Link>
        <ChevronRightIcon className="size-3.5" />
        <Link href={`/recipes?category=${recipe.category}`} className="hover:text-foreground">
          {recipe.category}
        </Link>
      </nav>

      <div className="mt-5 flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-[999_1_26rem] flex-col gap-3">
          <h1 className="font-display text-[min(1.8889rem,42px)] leading-[1.12] sm:text-4xl">{recipe.title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {recipe.owner && <span className="text-base font-medium text-foreground">{possessive(recipe.owner.name)} recipe</span>}
            {recipe.owner && byline.length > 0 && " · "}
            {byline.join(" · ")}
          </p>
          {recipe.basedOn && (
            <p className="text-base text-muted-foreground">
              Based on{" "}
              <Link href={`/recipes/${recipe.basedOn.id}`} className="underline underline-offset-2 hover:text-foreground">
                {recipe.basedOn.ownerName ? `${possessive(recipe.basedOn.ownerName)} ` : ""}
                {recipe.basedOn.title}
              </Link>
            </p>
          )}
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-8">
            <Fact label="Prep" value={recipe.prepTime} />
            <Fact label="Cook" value={recipe.cookTime} />
            <Fact label="Makes" value={recipe.makes} />
            <Fact
              label="Made"
              value={
                recipe.timesMade > 0
                  ? `${recipe.timesMade} ${recipe.timesMade === 1 ? "time" : "times"}${recipe.lastMade ? ` · last ${shortDate(recipe.lastMade)}` : ""}`
                  : "Not yet"
              }
            />
          </dl>
          {recipe.tags.length > 0 && <p className="text-sm text-muted-foreground">{recipe.tags.join(", ")}</p>}
          <div className="mt-3 flex flex-wrap gap-2 max-sm:*:data-[slot=button]:flex-auto print:hidden">
            <MadeThis recipeId={recipe.id} title={recipe.title} />
            <AddDishPhoto recipeId={recipe.id} hasPhoto={recipe.hasDishPhoto} />
            <RecipeActions recipeId={recipe.id} />
          </div>
        </div>
        {recipe.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={recipe.photoUrl}
            alt={recipe.title}
            className="order-first aspect-[16/10] w-full min-w-0 flex-[1_1_18rem] rounded-xl bg-muted object-cover sm:order-none sm:aspect-[4/3] print:hidden"
          />
        ) : (
          <div className="order-first flex aspect-[16/10] w-full min-w-0 flex-[1_1_18rem] items-center justify-center rounded-xl bg-muted text-muted-foreground sm:order-none sm:aspect-[4/3] print:hidden">
            <ImageIcon className="size-7" />
            <span className="sr-only">No photo yet</span>
          </div>
        )}
      </div>

      <RecipeView
        recipeId={recipe.id}
        ingredients={recipe.ingredients}
        steps={recipe.steps}
        aside={<OriginalCards title={recipe.title} images={recipe.originals} />}
        after={
          <>
            {recipe.notes && (
              <section className="border-t pt-6">
                <SectionLabel>Side notes</SectionLabel>
                <p className="leading-relaxed whitespace-pre-line">{recipe.notes}</p>
              </section>
            )}
            {recipe.cookNotes.length > 0 && (
              <section className="border-t pt-6">
                <SectionLabel>Cook notes</SectionLabel>
                <ul className="flex flex-col gap-3">
                  {recipe.cookNotes.map((n) => (
                    <li key={n.id} className="text-base leading-relaxed">
                      <span className="font-medium">{n.member.name}</span>{" "}
                      <span className="text-muted-foreground">· {shortDate(n.cookedOn)}</span>
                      <p className="text-muted-foreground">{n.note}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <section className="border-t pt-6 print:hidden">
              <SectionLabel>Comments</SectionLabel>
              {recipe.comments.length > 0 && (
                <ul className="mb-4 flex flex-col gap-3">
                  {recipe.comments.map((c) => (
                    <li key={c.id} className="flex gap-2.5">
                      <Avatar>{initials(c.author.name)}</Avatar>
                      <div className="text-base leading-relaxed">
                        <span className="font-medium">{c.author.name}</span>{" "}
                        <span className="text-muted-foreground">· {relativeTime(c.createdAt)}</span>
                        <p className="text-muted-foreground">{c.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <RecipeCommentForm recipeId={recipe.id} />
            </section>
          </>
        }
      />
    </main>
  );
}
