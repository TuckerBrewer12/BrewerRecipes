"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { RecipeDraft } from "@/lib/recipe/draft";
import { applyAnswers, type DetailField, type MissingAnswers, type MissingInfo } from "@/lib/recipe/missing";

const DETAILS: Record<DetailField, { label: string; placeholder: string }> = {
  title: { label: "Title", placeholder: "Espresso Brownies" },
  ownerName: { label: "Whose recipe", placeholder: "Grandma Brewer" },
  makes: { label: "Makes", placeholder: "Serves 6" },
  prepTime: { label: "Prep", placeholder: "15 min" },
  cookTime: { label: "Cook", placeholder: "30–40 min" },
};

export function MissingInfoForm({
  draft,
  missing,
  people,
  onDone,
}: {
  draft: RecipeDraft;
  missing: MissingInfo;
  people: string[];
  onDone: (draft: RecipeDraft) => void;
}) {
  const [answers, setAnswers] = useState<MissingAnswers>(() => ({
    details: {},
    ingredients: {},
    steps: Object.fromEntries(missing.steps.map((q) => [q.key, draft.steps.find((s) => s.key === q.key)?.text ?? ""])),
  }));

  const setAmount = (key: string, patch: Partial<{ quantity: string; unit: string }>) =>
    setAnswers((a) => ({
      ...a,
      ingredients: { ...a.ingredients, [key]: { ...(a.ingredients[key] ?? { quantity: "", unit: "" }), ...patch } },
    }));

  return (
    <form
      className="flex flex-col gap-10"
      onSubmit={(e) => {
        e.preventDefault();
        onDone(applyAnswers(draft, answers));
      }}
    >
      <p className="text-sm text-muted-foreground">
        We couldn’t find these in the recipe. Fill in what you know and leave the rest blank.
      </p>

      {missing.details.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-semibold">Details</h2>
          {missing.details.map((f) => (
            <div key={f} className="grid gap-2">
              <Label htmlFor={`missing-${f}`}>{DETAILS[f].label}</Label>
              <Input
                id={`missing-${f}`}
                list={f === "ownerName" ? "missing-people" : undefined}
                value={answers.details[f] ?? ""}
                onChange={(e) => setAnswers((a) => ({ ...a, details: { ...a.details, [f]: e.target.value } }))}
                placeholder={DETAILS[f].placeholder}
                autoComplete="off"
              />
            </div>
          ))}
          <datalist id="missing-people">
            {people.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </section>
      )}

      {missing.ingredients.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-semibold">How much?</h2>
          {missing.ingredients.map((key) => {
            const name = draft.ingredients.find((i) => i.key === key)?.name ?? "";
            return (
              <div key={key} className="flex items-center gap-2">
                <Input
                  aria-label={`Amount of ${name}`}
                  value={answers.ingredients[key]?.quantity ?? ""}
                  onChange={(e) => setAmount(key, { quantity: e.target.value })}
                  placeholder="1/2"
                  className="w-16 shrink-0"
                />
                <Input
                  aria-label={`Unit for ${name}`}
                  value={answers.ingredients[key]?.unit ?? ""}
                  onChange={(e) => setAmount(key, { unit: e.target.value })}
                  placeholder="cup"
                  className="w-24 shrink-0"
                />
                <span className="min-w-0 text-sm">{name}</span>
              </div>
            );
          })}
        </section>
      )}

      {missing.steps.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="font-semibold">Steps</h2>
          {missing.steps.map((q) => (
            <div key={q.key} className="grid gap-2">
              <Label htmlFor={`missing-${q.key}`}>{q.question}</Label>
              <Textarea
                id={`missing-${q.key}`}
                value={answers.steps[q.key]}
                onChange={(e) => setAnswers((a) => ({ ...a, steps: { ...a.steps, [q.key]: e.target.value } }))}
                className="min-h-10"
                rows={2}
              />
              <p className="text-[0.8125rem] text-muted-foreground">
                Step {draft.steps.findIndex((s) => s.key === q.key) + 1}. Add the answer to the step.
              </p>
            </div>
          ))}
        </section>
      )}

      <div className="flex justify-end border-t pt-5">
        <Button type="submit">Continue to review</Button>
      </div>
    </form>
  );
}
