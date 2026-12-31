import Link from "next/link";

import type { RecipeCard } from "@/lib/queries";
import { CATEGORIES } from "@/lib/recipe/draft";
import { cn } from "@/lib/utils";

const COLORS: Record<string, string> = {
  Breakfast: "#f5c08a",
  Main: "#e9a58c",
  Side: "#c3d58e",
  Soup: "#f0b27f",
  Salad: "#a8d3a0",
  Dessert: "#a9cbe0",
  Bread: "#f3d27a",
  Drink: "#c9bfe6",
  Holiday: "#e8a9b4",
  Other: "#cfd6d2",
};
const PLURAL: Record<string, string> = { Main: "Mains", Side: "Sides", Soup: "Soups", Salad: "Salads", Dessert: "Desserts", Drink: "Drinks" };
const TAB_POSITIONS = ["ml-0", "ml-[33%]", "ml-[66%]"];

function Section({ label, color, position, recipes }: { label: string; color: string; position: number; recipes: RecipeCard[] }) {
  return (
    <section>
      <h2 className={cn("w-[34%] truncate rounded-t-lg px-3.5 pt-2 pb-1.5 text-sm font-semibold", TAB_POSITIONS[position % 3])} style={{ background: color }}>
        {label}
      </h2>
      <ul className={cn("rounded-b-xl px-5 pt-1.5 pb-4", position % 3 === 0 ? "rounded-tr-xl" : position % 3 === 1 ? "rounded-t-xl" : "rounded-tl-xl")} style={{ background: color }}>
        {recipes.map((r) => (
          <li key={r.id} className="border-b border-foreground/15 last:border-0">
            <Link href={`/recipes/${r.id}`} className="flex min-h-12 items-baseline justify-between gap-3 py-2.5 hover:underline">
              <span className="text-lg leading-snug font-semibold">{r.title}</span>
              <span className="shrink-0 text-sm">{r.owner?.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Tabbed cards by category, or one stack in best-match order for a search. */
export function RecipeTin({ recipes, grouped }: { recipes: RecipeCard[]; grouped: boolean }) {
  if (!grouped) return <Section label="Found" color={COLORS.Bread} position={0} recipes={recipes} />;
  const sections = CATEGORIES.map((c) => ({ c, recipes: recipes.filter((r) => r.category === c) })).filter((s) => s.recipes.length);
  return (
    <div className="grid items-start gap-x-6 gap-y-5 md:grid-cols-2">
      {sections.map((s, i) => (
        <Section key={s.c} label={PLURAL[s.c] ?? s.c} color={COLORS[s.c]} position={i} recipes={s.recipes} />
      ))}
    </div>
  );
}
