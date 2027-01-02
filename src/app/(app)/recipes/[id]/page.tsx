import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRightIcon, CopyIcon, PencilIcon } from "lucide-react";
import { cache } from "react";

import { CookAdded } from "@/components/cook-log/cook-added";
import { CookNotes } from "@/components/cook-log/cook-notes";
import { MadeThis } from "@/components/cook-log/made-this";
import { CommentBox } from "@/components/feed/comment-box";
import { CommentItem } from "@/components/feed/comment-item";
import { JustDone } from "@/components/recipe/just-done";
import { OriginalCard } from "@/components/recipe/original-card";
import { PrintButton } from "@/components/recipe/print-button";
import { NoPhoto } from "@/components/recipe/recipe-card";
import { RecipeView } from "@/components/recipe/recipe-view";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { isMyCook } from "@/lib/cook-log";
import { getRecipe } from "@/lib/recipe/get";
import { mayChange } from "@/lib/recipe/remove";
import { requireMember } from "@/lib/sign-in/current-member";
import { possessive, whoseTitle } from "@/lib/utils";

const load = cache(getRecipe);

export async function generateMetadata(props: PageProps<"/recipes/[id]">): Promise<Metadata> {
  await requireMember();
  return { title: (await load((await props.params).id))?.title ?? "Recipe" };
}

// The server's clock is in UTC, which is already tomorrow on a US evening. "2027-01-01" is a day, not a time.
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: iso.length === 10 ? "UTC" : "America/New_York" });

export default async function RecipePage(props: PageProps<"/recipes/[id]">) {
  const me = await requireMember();
  const recipe = await load((await props.params).id);
  if (!recipe) notFound();
  const { just, cook } = await props.searchParams;
  const myCook = just === "made" && typeof cook === "string" && (await isMyCook(cook, recipe.id, me.id)) && cook;

  const byline = [
    `Added by ${recipe.uploader.name}`,
    recipe.editor && `Edited by ${recipe.editor.name}, ${day(recipe.updatedAt)}`,
    recipe.source && `From ${recipe.source}`,
  ].filter(Boolean);
  const made = recipe.timesMade > 0 && `${recipe.timesMade} ${recipe.timesMade === 1 ? "time" : "times"}, last ${day(recipe.lastMade!)}`;
  const facts = Object.entries({ Prep: recipe.prepTime, Cook: recipe.cookTime, Makes: recipe.makes, Made: made }).filter(([, value]) => value);
  const photo = "aspect-[16/10] w-full rounded-xl sm:aspect-[4/3]";
  const crumb = "focus-outline inline-flex min-h-[48px] min-w-[48px] items-center hover:text-foreground";

  return (
    <article className="-mt-6 sm:-mt-4">
      {just === "edited" && (
        <JustDone>
          <Alert kind="success" title="Your changes are saved">
            Everyone in the family sees the new version.
          </Alert>
        </JustDone>
      )}
      {just === "copied" && (
        <JustDone>
          <Alert kind="success" title="Your copy is saved">
            It’s in the library for everyone to see.
          </Alert>
        </JustDone>
      )}
      {myCook && (
        <JustDone key={myCook}>
          <CookAdded cookId={myCook} recipe={{ id: recipe.id, title: recipe.title }} times={recipe.timesMade} />
        </JustDone>
      )}
      <nav aria-label="Breadcrumb" className="flex items-center gap-[0.35em] text-sm text-muted-foreground print:hidden">
        <Link href="/recipes" className={crumb}>
          Recipes
        </Link>
        <ChevronRightIcon aria-hidden className="size-[0.9em]" />
        <Link href={`/recipes?category=${recipe.category}`} className={crumb}>
          {recipe.category}
        </Link>
      </nav>

      <div className="flex flex-col gap-[1em] sm:mt-[0.5em] sm:flex-row-reverse sm:items-start sm:gap-[2.5em]">
        <div className="sm:min-w-0 sm:flex-1 print:hidden">
          {recipe.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={recipe.photoUrl} alt="" className={`${photo} bg-muted object-cover`} />
          ) : (
            <NoPhoto className={photo} />
          )}
        </div>
        <div className="min-w-0 sm:flex-[1.7]">
          <h1 className="font-display text-[min(1.8889rem,42px)] leading-[1.12] sm:text-4xl">{recipe.title}</h1>
          <div className="mt-[0.6em]">
            {recipe.owner && <p className="font-medium">{possessive(recipe.owner.name)} recipe</p>}
            <p className="text-sm text-muted-foreground">{byline.join(" · ")}</p>
            {recipe.basedOn && (
              <p className="text-sm text-muted-foreground">
                Based on{" "}
                <Link href={`/recipes/${recipe.basedOn.id}`} className="underline underline-offset-2 hover:text-foreground">
                  {whoseTitle(recipe.basedOn.title, recipe.basedOn.ownerName)}
                </Link>
              </p>
            )}
          </div>
          {facts.length > 0 && (
            <dl className="mt-[1em] grid grid-cols-2 gap-x-[1em] gap-y-[0.75em] sm:flex sm:flex-wrap sm:gap-x-[2.25em]">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="leading-[1.35] font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-[1.25em] flex flex-wrap gap-[0.5em] max-sm:*:flex-auto print:hidden">
            <MadeThis recipe={{ id: recipe.id, title: recipe.title }} />
            {mayChange(recipe, me) && (
              <Button asChild variant="outline">
                <Link href={`/recipes/${recipe.id}/edit`}>
                  <PencilIcon aria-hidden />
                  Edit
                </Link>
              </Button>
            )}
            <PrintButton />
            <Button asChild variant="outline">
              <Link href={`/recipes/${recipe.id}/copy`}>
                <CopyIcon aria-hidden />
                Make a copy
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <RecipeView
        ingredients={recipe.ingredients}
        steps={recipe.steps}
        originals={recipe.originals.length > 0 && <OriginalCard title={recipe.title} photos={recipe.originals.map((o) => o.url)} />}
        notes={
          <>
            {recipe.notes && (
              <section className="border-t pt-[1.5em]">
                <h2 className="text-lg leading-[1.3] font-semibold">Side notes</h2>
                <p className="mt-[0.4em] whitespace-pre-line">{recipe.notes}</p>
              </section>
            )}
            <CookNotes notes={recipe.cookNotes} meId={me.id} />
            <section className="border-t pt-[1.5em] print:hidden">
              <h2 className="mb-[0.25em] text-lg leading-[1.3] font-semibold">Comments</h2>
              <ul>
                {recipe.comments.map((c) => (
                  <CommentItem key={c.id} comment={c} canDelete={me.isAdmin || me.id === c.author.id} />
                ))}
              </ul>
              <div className="mt-[0.75em]">
                <CommentBox recipeId={recipe.id} />
              </div>
            </section>
          </>
        }
      />
    </article>
  );
}
