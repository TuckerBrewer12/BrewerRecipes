import type { Metadata } from "next";
import Link from "next/link";
import { CameraIcon, ImageIcon, ListFilterIcon, SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { requireMember } from "@/lib/auth";
import { listMembers, listPeople, listRecipes, type RecipeFilters } from "@/lib/queries";
import { CATEGORIES } from "@/lib/recipe/draft";

export const metadata: Metadata = { title: "Recipes" };

export default async function RecipesPage(props: PageProps<"/recipes">) {
  await requireMember();
  const sp = await props.searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters: RecipeFilters = {
    q: str("q"),
    category: str("category"),
    owner: str("owner"),
    uploader: str("uploader"),
    sort: str("sort") as RecipeFilters["sort"],
  };
  const [recipes, people, members] = await Promise.all([listRecipes(filters), listPeople(), listMembers()]);
  const filtered = Boolean(filters.q || filters.category || filters.owner || filters.uploader);

  return (
    <main className="mx-auto flex max-w-[58rem] flex-col gap-6 px-[16px] pt-6 pb-16 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Recipes</h1>
        <span className="text-base text-muted-foreground">
          {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
        </span>
      </div>

      <form className="group flex flex-wrap items-center gap-2" role="search">
        <label className="relative min-w-0 flex-[1_1_100%]">
          <span className="sr-only">Search recipes</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={filters.q} placeholder="Name, ingredient, brand or person" className="pl-9" />
        </label>
        <Button asChild variant="outline" className="flex-auto has-checked:bg-muted sm:hidden">
          <label className="has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50">
            <input type="checkbox" defaultChecked={filtered} className="sr-only" />
            <ListFilterIcon />
            Filters
          </label>
        </Button>
        <Button asChild variant="outline" className="flex-auto sm:hidden">
          <Link href="/recipes/scan">
            <CameraIcon />
            Scan recipes
          </Link>
        </Button>
        <div className="flex w-full flex-wrap gap-2 max-sm:hidden max-sm:*:flex-auto max-sm:group-has-[input:checked]:flex sm:w-auto">
        <label>
          <span className="sr-only">Category</span>
          <NativeSelect name="category" defaultValue={filters.category ?? ""}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span className="sr-only">Whose recipe</span>
          <NativeSelect name="owner" defaultValue={filters.owner ?? ""}>
            <option value="">Anyone’s recipe</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span className="sr-only">Added by</span>
          <NativeSelect name="uploader" defaultValue={filters.uploader ?? ""}>
            <option value="">Added by anyone</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <NativeSelect name="sort" defaultValue={filters.sort ?? ""}>
            <option value="">Best match</option>
            <option value="recent">Recently added</option>
            <option value="most-made">Most made</option>
            <option value="title">A to Z</option>
          </NativeSelect>
        </label>
        <Button type="submit" variant="outline">
          Apply
        </Button>
        {filtered && (
          <Button asChild variant="ghost">
            <Link href="/recipes">Clear</Link>
          </Button>
        )}
        </div>
      </form>

      {recipes.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-input px-6 py-14 text-center text-base text-muted-foreground">
          {filtered ? "No recipes match that." : "No recipes yet. Scan a card or type one in to get started."}
        </div>
      ) : (
        <ul className="grid sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] sm:gap-x-6 sm:gap-y-8">
          {recipes.map((r) => (
            <li key={r.id} className="max-sm:border-t">
              <Link href={`/recipes/${r.id}`} className="flex gap-2.5 hover:underline max-sm:items-center max-sm:py-3 sm:flex-col">
                {r.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.photoUrl} alt="" className="aspect-[4/3] w-26 shrink-0 rounded-lg bg-muted object-cover sm:w-full" loading="lazy" />
                ) : (
                  <div className="flex aspect-[4/3] w-26 shrink-0 items-center justify-center rounded-lg bg-muted sm:w-full text-muted-foreground">
                    <ImageIcon className="size-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="font-display text-lg leading-snug">{r.title}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {[r.owner?.name, r.category, r.timesMade > 0 ? `Made ${r.timesMade}×` : null].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
