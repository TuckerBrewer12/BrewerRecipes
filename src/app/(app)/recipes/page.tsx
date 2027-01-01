import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon, UsersIcon } from "lucide-react";

import { Back, RowLink } from "@/components/back";
import { CarryOn } from "@/components/recipe/carry-on";
import { BigCard, CardRow } from "@/components/recipe/cards";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth";
import { findCards } from "@/lib/recipe/cards";
import { MEALS, TASTES } from "@/lib/recipe/facts";

export const metadata: Metadata = { title: "Recipes" };

function SearchBox({ q }: { q?: string }) {
  return (
    <form role="search" action="/recipes" className="flex min-h-16 items-center gap-3 rounded-[20px] border-2 border-input px-[18px] focus-within:ring-3 focus-within:ring-ring/50">
      <SearchIcon aria-hidden className="size-7 shrink-0 stroke-[2.2]" />
      <input name="q" type="search" enterKeyHint="search" defaultValue={q} aria-label="Search recipes" placeholder="Search recipes" className="min-h-14 w-full min-w-0 bg-transparent text-lg font-medium outline-none placeholder:text-foreground" />
    </form>
  );
}

export default async function RecipesPage(props: PageProps<"/recipes">) {
  await requireMember();
  const sp = await props.searchParams;
  const str = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const q = str("q")?.trim();
  const meal = MEALS[str("meal") ?? ""] && str("meal");
  const taste = TASTES.find((t) => t === str("taste"));
  const quick = str("time") === "quick";
  const owner = str("owner");
  const people = Math.min(100, Math.max(0, Math.round(Number(str("people")) || 0))) || undefined;
  const cards = await findCards({ q, meal, taste, quick, owner });

  if (!q && !meal && !taste && !quick && !owner && !people && !str("all")) {
    // A different dinner first each day.
    const dinners = cards.filter((c) => MEALS.Dinner.includes(c.category));
    const day = Math.floor(new Date().getTime() / 86_400_000);
    const turn = dinners.length ? day % dinners.length : 0;
    const [first, ...rest] = [...dinners.slice(turn), ...dinners.slice(0, turn), ...cards.filter((c) => !dinners.includes(c))];
    return (
      <main className="page gap-7">
        <h1 className="sr-only">Family recipes</h1>
        <div className="flex flex-col gap-3">
          <SearchBox />
          <div className="flex flex-wrap gap-3">
            {["meal=Dinner", "taste=Sweet", "taste=Salty"].map((c) => (
              <Link key={c} href={`/recipes?${c}`} className="chip">
                {c.split("=")[1]}
              </Link>
            ))}
          </div>
          <RowLink href="/find" icon={<UsersIcon className="stroke-[2.2]" />}>
            How many people?
          </RowLink>
        </div>
        <CarryOn />
        {first ? (
          <>
            <section className="flex flex-col gap-4">
              <h2 className="text-[1.5rem] leading-tight font-bold tracking-[-0.015em]">Cook tonight</h2>
              <BigCard card={first} />
            </section>
            {rest.slice(0, 2).map((c) => (
              <CardRow key={c.id} card={c} />
            ))}
            {cards.length > 3 && (
              <Button asChild variant="outline">
                <Link href="/recipes?all=1">See all {cards.length} recipes</Link>
              </Button>
            )}
          </>
        ) : (
          <section className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold">No recipes yet</h2>
            <p className="text-muted-foreground">Add the first one and it will show here.</p>
            <Button asChild>
              <Link href="/add">Add a recipe</Link>
            </Button>
          </section>
        )}
      </main>
    );
  }

  const what = meal ? { Breakfast: "breakfasts", Dinner: "dinners", Dessert: "desserts", Bread: "breads", Drink: "drinks", Holiday: "holiday recipes" }[meal] : "recipes";
  const words = [quick && "quick", taste?.toLowerCase(), what].filter(Boolean).join(" ");
  const title = (q ? `“${q}”` : words === "recipes" ? "All recipes" : words[0].toUpperCase() + words.slice(1)) + (people ? ` for ${people}` : "");
  const same = new URLSearchParams(Object.entries({ q, meal, taste, time: quick ? "quick" : undefined, owner, people: people?.toString() }).filter((e): e is [string, string] => !!e[1]));
  return (
    <main className="page">
      <div className="flex flex-wrap gap-3">
        <Back href="/recipes" />
        <Button asChild variant="outline" className="flex-1">
          <Link href={`/find?${same}`}>Change choices</Link>
        </Button>
      </div>
      {(q || str("all")) && <SearchBox q={q} />}
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold tracking-[-0.015em]">{title}</h1>
        {cards.length === 0 && <p className="text-muted-foreground">{q ? "Nothing matches that. Try fewer words, or one ingredient." : "No recipes match all of that. Change one of your choices."}</p>}
        <ul className="flex flex-col gap-6">
          {cards.map((c) => (
            <li key={c.id}>
              <CardRow card={c} people={people} whose />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
