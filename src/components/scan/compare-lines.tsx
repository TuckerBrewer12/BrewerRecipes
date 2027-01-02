"use client";

import { useEffect, useState } from "react";

import { CheckNote } from "@/components/recipe/check-note";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PhotoViewer } from "@/components/ui/photos";
import { Textarea } from "@/components/ui/textarea";
import type { IngredientDraft, Reading, RecipeDraft, StepDraft } from "@/lib/models";

type Patch = Partial<IngredientDraft> & Partial<StepDraft>;

/** The lines that were hard to read, in the order they are on the page. */
export const linesToCheck = (draft: RecipeDraft) => [...draft.ingredients, ...draft.steps].filter((row) => row.uncertain).map((row) => row.key);

const FIELDS = [
  ["quantity", "Amount"],
  ["unit", "Unit"],
  ["name", "Ingredient"],
  ["brand", "Brand"],
  ["note", "Note"],
] as const;

export function CompareLines({
  draft,
  urls,
  onChange,
  onPick,
  onDone,
}: {
  draft: RecipeDraft;
  urls: string[];
  onChange: (key: string, patch: Patch) => void;
  onPick: (key: string, reading: Reading) => void;
  onDone: () => void;
}) {
  const [keys] = useState(() => linesToCheck(draft));
  const [at, setAt] = useState(0);
  const key = keys[at];
  const ingredient = draft.ingredients.find((i) => i.key === key);
  const stepAt = draft.steps.findIndex((s) => s.key === key);
  const step = draft.steps[stepAt];
  const last = at === keys.length - 1;

  function next() {
    if (last) onDone();
    else setAt(at + 1);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    return () => window.scrollTo(0, 0);
  }, []);

  return (
    <div className="flex flex-col gap-[1.25em]">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Compare with the card</h1>
        <p role="status" className="mt-[0.4em] text-muted-foreground">
          {at + 1} of {keys.length} {keys.length === 1 ? "line" : "lines"} to check
        </p>
      </div>
      <div className="grid items-start gap-[1.25em] lg:grid-cols-[1.2fr_1fr] lg:gap-[2.25em]">
        <PhotoViewer urls={urls} />
        <form
          key={key}
          className="flex min-w-0 flex-col gap-[1em]"
          onSubmit={(e) => {
            e.preventDefault();
            onChange(key, { uncertain: null });
            next();
          }}
        >
          <h2 className="text-lg leading-[1.3] font-semibold">Is this right?</h2>
          {ingredient && (
            <div className="grid grid-cols-2 gap-x-[0.75em] gap-y-[1em]">
              {FIELDS.filter(([field]) => field !== "brand" || ingredient.brand != null).map(([field, label]) => (
                <Field key={field} label={label} className={field === "quantity" || field === "unit" ? "min-w-0" : "col-span-2 min-w-0"}>
                  <Input value={ingredient[field] ?? ""} autoComplete="off" onChange={(e) => onChange(key, { [field]: e.target.value })} />
                </Field>
              ))}
            </div>
          )}
          {step && (
            <Field label={`Step ${stepAt + 1}`}>
              <Textarea rows={3} value={step.text} onChange={(e) => onChange(key, { text: e.target.value })} />
            </Field>
          )}
          <CheckNote
            reason={(ingredient ?? step)?.uncertain}
            readings={ingredient?.readings}
            onPick={(reading) => {
              onPick(key, reading);
              next();
            }}
          />
          <div className="flex flex-col gap-[0.5em] sm:flex-row-reverse">
            <Button type="submit">{last ? "Looks right, done" : "Looks right, next"}</Button>
            <Button type="button" variant="ghost" onClick={onDone}>
              Back to the recipe
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
