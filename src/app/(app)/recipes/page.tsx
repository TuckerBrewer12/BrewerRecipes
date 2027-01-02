import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { BookOpenIcon, SearchIcon } from "lucide-react";

import { RecipeCard } from "@/components/recipe/recipe-card";
import { RecipeFilters } from "@/components/recipe/recipe-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Empty } from "@/components/ui/status";
import { findRecipes, recipeChoices, type RecipeFilters as Filters } from "@/lib/recipe/find";
import { requireMember } from "@/lib/sign-in/current-member";

export const metadata: Metadata = { title: "Recipes" };

const PAGE = 60;
const SORTS = { recent: "Recently added first", title: "A to Z", "most-made": "Most made first" };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const count = (n: number) => `${n} ${n === 1 ? "recipe" : "recipes"}`;

export default async function RecipesPage(props: PageProps<"/recipes">) {
  await requireMember();
  const params = await props.searchParams;
  const word = (key: string) => (typeof params[key] === "string" && params[key].trim()) || undefined;
  const q = word("q");
  const category = word("category");
  // Anything typed into the address by hand that the database would choke on is ignored.
  const owner = UUID.test(word("owner") ?? "") ? word("owner") : undefined;
  const sort = Object.hasOwn(SORTS, word("sort") ?? "") ? (word("sort") as Filters["sort"]) : undefined;
  const show = Math.min(Math.max(Number(word("show")) || PAGE, PAGE), 1000);

  const [{ recipes, total }, choices] = await Promise.all([
    findRecipes({ q, category, owner, sort }, { limit: show }),
    recipeChoices(),
  ]);
  const filtered = Boolean(category || owner);
  const given = Object.entries({ q, category, owner, sort }).filter((e): e is [string, string] => Boolean(e[1]));
  const more = new URLSearchParams([...given, ["show", String(show + PAGE)]]);

  return (
    <div className="flex flex-col gap-[0.75em] sm:gap-[1.25em]">
      <div className="flex items-baseline justify-between gap-[0.75em]">
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Recipes</h1>
        <span className="text-muted-foreground">{count(total)}</span>
      </div>

      <div className="flex gap-[0.5em] max-sm:flex-col">
        <Form action="/recipes" role="search" className="relative min-w-0 flex-1">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-[0.65em] size-[1em] -translate-y-1/2 text-muted-foreground" />
          <Input
            key={q}
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Name or ingredient"
            aria-label="Search by name or ingredient"
            enterKeyHint="search"
            className="pl-[2.2em]"
          />
          {given.map(([name, value]) => name !== "q" && <input key={name} type="hidden" name={name} value={value} />)}
        </Form>
        <RecipeFilters q={q} sort={sort} owner={owner} category={category} owners={choices.owners} categories={choices.categories} />
      </div>

      {recipes.length > 0 ? (
        <>
          <p className="mt-[0.25em] text-sm text-muted-foreground">{sort ? SORTS[sort] : q ? "Best match first" : SORTS.recent}</p>
          <ul className="grid sm:grid-cols-2 sm:gap-x-[1.75em] sm:gap-y-[2.25em] lg:grid-cols-3">
            {recipes.map((r) => (
              <li key={r.id} className="max-sm:border-t">
                <RecipeCard recipe={r} />
              </li>
            ))}
          </ul>
          {total > recipes.length && (
            <Button asChild variant="outline" className="self-center">
              <Link href={`/recipes?${more}`} scroll={false}>
                Show more recipes
              </Link>
            </Button>
          )}
        </>
      ) : (
        <div className="py-[3em]">
          {q || filtered ? (
            <Empty
              icon={SearchIcon}
              title={q ? `No recipes match “${q}”` : "No recipes match those filters"}
              description={filtered ? `Try another word, or look through all ${count(choices.total)} without the filters.` : "Try another word."}
            >
              {filtered && (
                <Button asChild>
                  <Link href={q ? `/recipes?q=${encodeURIComponent(q)}` : "/recipes"}>Clear filters</Link>
                </Button>
              )}
              {q && (
                <Button asChild variant="outline">
                  <Link href="/recipes">Clear search</Link>
                </Button>
              )}
            </Empty>
          ) : (
            <Empty icon={BookOpenIcon} title="No recipes yet" description="The family’s recipes will show up here." />
          )}
        </div>
      )}
    </div>
  );
}
