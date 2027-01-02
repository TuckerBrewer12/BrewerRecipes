"use client";

import Link from "next/link";
import { useState } from "react";

import { RecipeGrid } from "@/components/recipe/recipe-grid";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Ingredient, Step } from "@/lib/models";
import { layoutGrid } from "@/lib/recipe/grid";
import { displayAmount } from "@/lib/recipe/quantity";

const SCALES = [
  ["0.5", "½×", "Half"],
  ["1", "1×", "As written"],
  ["2", "2×", "Double"],
];

const startsSection = (rows: { section: string | null }[], i: number) => Boolean(rows[i].section) && rows[i].section !== rows[i - 1]?.section;

type Props = { ingredients: Ingredient[]; steps: Step[]; originals: React.ReactNode; notes: React.ReactNode };

export function RecipeView({ ingredients, steps, originals, notes }: Props) {
  const [view, setView] = useState("recipe");
  const [scale, setScale] = useState("1");
  const [units, setUnits] = useState("us");
  const amount = (i: Ingredient) => {
    const a = displayAmount(i.quantityText, i.quantity, i.unit, Number(scale), units === "metric" ? "metric" : "us");
    return [a.amount, a.unit].filter(Boolean).join(" ");
  };

  const line = (i: Ingredient) => (
    <>
      {amount(i) && <span className="font-medium">{amount(i)}</span>} {[i.brand, i.name].filter(Boolean).join(" ")}
      {i.note && <span className="text-muted-foreground"> · {i.note}</span>}
    </>
  );
  const grid = layoutGrid(ingredients.map((i) => i.id), steps);
  const byId = new Map(ingredients.map((i) => [i.id, i]));

  return (
    <>
      <div className="mt-[2em] flex flex-wrap gap-[0.5em] border-b pb-[1em] max-sm:*:flex-auto sm:justify-end print:hidden">
        {grid && (
          <Tabs value={view} onValueChange={setView} className="max-sm:basis-full! sm:mr-auto">
            <TabsList aria-label="View">
              <TabsTrigger value="recipe">Recipe</TabsTrigger>
              <TabsTrigger value="grid">Grid</TabsTrigger>
            </TabsList>
          </Tabs>
        )}
        <Tabs value={scale} onValueChange={setScale}>
          <TabsList aria-label="Scale">
            {SCALES.map(([value, label, name]) => (
              <TabsTrigger key={value} value={value} aria-label={name}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Tabs value={units} onValueChange={setUnits}>
          <TabsList aria-label="Units">
            <TabsTrigger value="us">US</TabsTrigger>
            <TabsTrigger value="metric">Metric</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {grid && view === "grid" && <RecipeGrid layout={grid} ingredient={(id) => line(byId.get(id)!)} />}

      {/* Hidden, not removed, so the ticks are still there after a look at the grid. */}
      {/* On a phone the card comes last. On a computer it sits under the ingredients. */}
      <div hidden={view === "grid"} className="mt-[1.5em] grid gap-[1.75em] sm:grid-cols-[1fr_1.45fr] sm:grid-rows-[auto_1fr] sm:gap-x-[3.5em] print:block print:space-y-[1.5em]">
        <section>
          <h2 className="mb-[0.25em] text-lg leading-[1.3] font-semibold">Ingredients</h2>
          <ul className="text-lg">
            {ingredients.map((i, n) => (
              <li key={i.id}>
                {startsSection(ingredients, n) && <h3 className="mt-[0.75em] text-base font-semibold">{i.section}</h3>}
                <label className="flex min-h-[48px] cursor-pointer items-start gap-[0.6em] py-[0.4em] print:min-h-0 print:py-[0.1em] has-data-[state=checked]:text-muted-foreground has-data-[state=checked]:line-through">
                  <Checkbox className="mt-[0.1em] print:hidden" />
                  <span>{line(i)}</span>
                </label>
                {i.linkedRecipe && (
                  <Link href={`/recipes/${i.linkedRecipe.id}`} className="inline-flex min-h-[48px] items-center text-base text-primary underline underline-offset-2">
                    See {i.linkedRecipe.title}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>

        <div className="flex flex-col gap-[1.75em] sm:col-start-2 sm:row-span-2 sm:row-start-1">
          <section>
            <h2 className="mb-[0.75em] text-lg leading-[1.3] font-semibold">Steps</h2>
            <ol className="flex flex-col gap-[0.95em] text-lg leading-[1.45]">
              {steps.map((s, n) => (
                <li key={s.id}>
                  {startsSection(steps, n) && <h3 className="mb-[0.5em] text-base font-semibold">{s.section}</h3>}
                  <div className="flex gap-[0.6em]">
                    <span aria-hidden className="min-w-[1.25em] shrink-0 text-muted-foreground tabular-nums">
                      {n + 1}
                    </span>
                    <span className="min-w-0">{s.text}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
          {notes}
        </div>

        {originals && <div className="print:hidden">{originals}</div>}
      </div>
    </>
  );
}
