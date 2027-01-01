import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquareIcon, PencilIcon, ScrollTextIcon, SearchIcon } from "lucide-react";

import { Back, Heading, RowLink } from "@/components/back";
import { Photo } from "@/components/photo";
import { AddDishPhoto } from "@/components/recipe/add-dish-photo";
import { MadeThis } from "@/components/recipe/made-this";
import { BiggerLetters, PrintAndCopy } from "@/components/recipe/recipe-actions";
import { RecipeView } from "@/components/recipe/recipe-view";
import { SaveButton } from "@/components/recipe/save-button";
import { requireMember } from "@/lib/auth";
import { makesWhat, sentence, tastesOf, timeText, totalMinutes } from "@/lib/recipe/facts";
import { getRecipe } from "@/lib/recipe/get";
import { sizeIn } from "@/lib/recipe/size";
import { getUnits } from "@/lib/units";
import { possessive, shortDate } from "@/lib/utils";

export async function generateMetadata(props: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return { title: (await getRecipe(id))?.title ?? "Recipe" };
}

export default async function RecipePage(props: PageProps<"/recipes/[id]">) {
  const me = await requireMember();
  const [{ id }, query, units] = await Promise.all([props.params, props.searchParams, getUnits()]);
  const recipe = await getRecipe(id);
  if (!recipe) notFound();

  const { people, text: makes } = makesWhat(recipe.makes);
  const time = timeText(totalMinutes(recipe.prepTime, recipe.cookTime));
  const tastes = tastesOf(recipe.tags);
  const facts = [time, people ? `written for ${people}` : makes && `makes ${makes.replace(/^makes\s+/i, "")}`].filter(Boolean).join(", ");
  const talk = recipe.comments.length + recipe.cookNotes.length;

  return (
    <main className="mx-auto max-w-[600px]">
      <div className="relative print:hidden">
        <Photo src={recipe.photoUrl} alt={recipe.title} className="h-[216px] w-full sm:h-80 sm:rounded-b-[24px]" eager />
        <div className="absolute inset-x-6 top-4 flex flex-wrap justify-between gap-2">
          <Back href="/recipes" white />
          <SaveButton recipeId={recipe.id} memberId={me.id} />
        </div>
      </div>
      <div className="page">
        <div>
          <Heading sub={recipe.owner && `${possessive(recipe.owner.name)} recipe`}>{recipe.title}</Heading>
          {tastes.length > 0 && <p className="mt-1 text-muted-foreground">{sentence(tastes)}</p>}
          {facts && <p className="mt-1 text-muted-foreground">{facts[0].toUpperCase() + facts.slice(1)}</p>}
          {recipe.basedOn && (
            <p className="mt-1 text-muted-foreground">
              Based on{" "}
              <Link href={`/recipes/${recipe.basedOn.id}`} className="font-semibold text-foreground underline underline-offset-4">
                {recipe.basedOn.ownerName ? `${possessive(recipe.basedOn.ownerName)} ` : ""}
                {recipe.basedOn.title}
              </Link>
            </p>
          )}
        </div>

        <RecipeView recipeId={recipe.id} people={people} makes={makes} start={sizeIn(people, query)} time={time} units={units} ingredients={recipe.ingredients} steps={recipe.steps} />

        {recipe.notes && (
          <section className="flex flex-col gap-2">
            <h2 className="text-2xl font-bold tracking-[-0.015em]">Notes</h2>
            <p className="text-lg whitespace-pre-line">{recipe.notes}</p>
          </section>
        )}

        <div className="flex flex-col gap-3 print:hidden">
          {recipe.originals.length > 0 && (
            <RowLink href={`/recipes/${recipe.id}/card`} icon={<ScrollTextIcon />}>
              Handwritten card
            </RowLink>
          )}
          <RowLink href={`/recipes/${recipe.id}/comments`} icon={<MessageSquareIcon />} more={talk ? `${talk} so far` : "Be the first to write one"}>
            Family comments
          </RowLink>
          <BiggerLetters on={me.largeText} />
          <MadeThis recipeId={recipe.id} title={recipe.title} />
          <RowLink href={`/recipes/${recipe.id}/edit`} icon={<PencilIcon />}>
            Change this recipe
          </RowLink>
          <AddDishPhoto recipeId={recipe.id} hasPhoto={recipe.hasDishPhoto} />
          <PrintAndCopy recipeId={recipe.id} />
          {tastes[0] && (
            <RowLink href={`/recipes?taste=${tastes.at(-1)}`} icon={<SearchIcon />}>
              More {tastes.at(-1)!.toLowerCase()} recipes
            </RowLink>
          )}
        </div>

        <p className="text-[1rem] text-muted-foreground">
          Added by {recipe.uploader.name}.
          {recipe.editor && recipe.updatedAt !== recipe.createdAt && ` Changed by ${recipe.editor.name}, ${shortDate(recipe.updatedAt)}.`}
          {recipe.source && ` From ${recipe.source}.`}
          {recipe.timesMade > 0 && ` Made ${recipe.timesMade} ${recipe.timesMade === 1 ? "time" : "times"}, last on ${shortDate(recipe.lastMade!)}.`}
        </p>
      </div>
    </main>
  );
}
