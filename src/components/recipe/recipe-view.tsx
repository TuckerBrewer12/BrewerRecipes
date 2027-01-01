"use client";

import Link from "next/link";
import { useState } from "react";

import { Amounts } from "@/components/recipe/amounts";
import { CarryOn } from "@/components/recipe/carry-on";
import { PEOPLE, peopleText, Stepper } from "@/components/recipe/people-picker";
import { Button } from "@/components/ui/button";
import type { Ingredient, Step } from "@/lib/models";
import { amountOf, sizeFor, type Units } from "@/lib/recipe/size";

const BATCHES = [0.5, 1, 1.5, 2, 3, 4, 5, 6].map((value) => ({ value, label: value === 0.5 ? "Half" : value === 1 ? "1 batch" : value === 1.5 ? "1½ batches" : `${value} batches` }));

type Props = { recipeId: string; people: number | null; makes: string | null; start: number; time: string | null; units: Units; ingredients: Ingredient[]; steps: Step[] };

export function RecipeView({ recipeId, people, makes, start, time, units, ingredients, steps }: Props) {
  const [n, setN] = useState(start);
  const size = sizeFor(people, n);
  const asWritten = size.scale === 1;
  const lines = ingredients.map((i) => ({ id: i.id, section: i.section, name: [i.brand, i.name].filter(Boolean).join(" "), note: i.note, ...amountOf(i, size.scale, units) }));
  const pick = (v: number) => {
    setN(v);
    // Coming back to this page keeps the number.
    window.history.replaceState(null, "", `?${sizeFor(people, v).query}`);
  };

  return (
    <>
      <section className="flex flex-col gap-3 print:hidden">
        <h2 className="text-2xl font-bold tracking-[-0.015em]">{people ? "How many people?" : "How much?"}</h2>
        {people ? (
          <Stepper label="How many people" text={peopleText(n)} options={PEOPLE} value={n} onPick={pick} />
        ) : (
          <Stepper label="How many batches" text={BATCHES.find((b) => b.value === n)?.label ?? `${n} batches`} options={BATCHES} value={n} onPick={pick} />
        )}
        <p className="text-muted-foreground" aria-live="polite">
          {asWritten
            ? people
              ? "These are the amounts as written."
              : makes && `One batch makes ${makes.replace(/^makes\s+/i, "")}.`
            : people
              ? `We changed the amounts to feed ${n}. The family’s recipe stays as it is.`
              : "We changed the amounts. The family’s recipe stays as it is."}
        </p>
      </section>

      <CarryOn recipeId={recipeId} />
      {steps.length > 0 && (
        <Button asChild className="print:hidden">
          <Link href={`/cook/${recipeId}?${size.query}`}>Start cooking</Link>
        </Button>
      )}

      {lines.length > 0 && (
        <section className="flex flex-col">
          <h2 className="text-2xl font-bold tracking-[-0.015em]">Ingredients {people ? size.text : ""}</h2>
          <Amounts lines={lines}>
            {(l) => {
              const other = ingredients.find((i) => i.id === l.id)?.linkedRecipe;
              return other ? (
                <Link href={`/recipes/${other.id}`} className="ml-2 font-semibold text-primary underline underline-offset-4">
                  See recipe
                </Link>
              ) : null;
            }}
          </Amounts>
        </section>
      )}

      {size.scale > 1 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold tracking-[-0.015em]">Making more than usual</h2>
          <p className="text-lg">Use a bigger pot or a second pan. {time ? `It may take longer than ${time}, so check it before you stop cooking.` : "It may take longer to cook, so check it before you stop."}</p>
        </section>
      )}

      {steps.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-[-0.015em]">Steps</h2>
          <ol className="flex flex-col gap-5 text-lg">
            {steps.map((s, i) => (
              <li key={s.id}>
                {s.section && s.section !== steps[i - 1]?.section && <h3 className="mb-2 text-xl font-bold">{s.section}</h3>}
                <div className="flex gap-3">
                  <span className="w-7 shrink-0 font-bold">{i + 1}</span>
                  <span className="min-w-0">{s.text}</span>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
