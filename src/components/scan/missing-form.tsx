"use client";

import { useState } from "react";
import { ZoomInIcon } from "lucide-react";

import { CheckNote } from "@/components/recipe/check-note";
import { PersonSelect } from "@/components/recipe/person-select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PhotoViewer } from "@/components/ui/photos";
import { Textarea } from "@/components/ui/textarea";
import type { RecipeDraft } from "@/lib/models";
import { applyAnswers, type DetailField, type MissingAnswers, type MissingInfo } from "@/lib/recipe/missing";

const DETAILS: Record<DetailField, { question: string; why?: string; label: string; placeholder: string }> = {
  title: { question: "What is this recipe called?", why: "There’s no title on the card.", label: "Title", placeholder: "Espresso Brownies" },
  ownerName: { question: "Whose recipe is it?", why: "There’s no name on the card.", label: "Person", placeholder: "" },
  makes: { question: "How much does it make?", label: "Makes", placeholder: "One 8×8 pan, or 12 cookies" },
  prepTime: { question: "How long is the prep?", label: "Prep", placeholder: "15 min" },
  cookTime: { question: "How long does it cook?", label: "Cook", placeholder: "30–40 min" },
};

function Question({ ask, why, children }: { ask: string; why: string; children: React.ReactNode }) {
  return (
    <section className="border-t pt-[1.25em]">
      <h2 className="leading-[1.4] font-medium">{ask}</h2>
      <p className="mt-[0.15em] mb-[0.6em] text-sm text-muted-foreground">{why}</p>
      {children}
    </section>
  );
}

export function MissingForm({
  draft,
  missing,
  people,
  photoUrls,
  heard,
  onDone,
}: {
  draft: RecipeDraft;
  missing: MissingInfo;
  people: string[];
  photoUrls?: string[];
  /** What someone said, when the recipe was read aloud and there is no card. */
  heard?: string;
  onDone: (draft: RecipeDraft) => void;
}) {
  const [answers, setAnswers] = useState<MissingAnswers>({ details: {}, ingredients: {}, steps: {} });
  const setDetail = (field: DetailField, value: string) => setAnswers((a) => ({ ...a, details: { ...a.details, [field]: value } }));
  const setAmount = (key: string, unit: string, patch: Partial<{ quantity: string; unit: string }>) =>
    setAnswers((a) => ({ ...a, ingredients: { ...a.ingredients, [key]: { ...(a.ingredients[key] ?? { quantity: "", unit }), ...patch } } }));

  return (
    <form
      className="flex flex-col gap-[1.25em]"
      onSubmit={(e) => {
        e.preventDefault();
        onDone(applyAnswers(draft, answers));
      }}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">{heard ? "A few things you didn’t say" : "A few things the card didn’t say"}</h1>
        <p className="mt-[0.4em] text-muted-foreground">Fill in what you know and leave the rest blank. You can add it later.</p>
      </div>

      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="sm:self-start">
            {!heard && <ZoomInIcon aria-hidden />}
            {heard ? "See what we heard" : "Look at the card"}
          </Button>
        </DialogTrigger>
        <DialogContent
          title={heard ? "What we heard" : "The card"}
          description={heard ? "Everything you said, as it was written down." : "Zoom in, then move the photo around."}
          className="sm:max-w-[44em]"
        >
          {heard ? <p className="max-h-[50vh] overflow-y-auto whitespace-pre-line">{heard}</p> : <PhotoViewer urls={photoUrls ?? []} />}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button">Done</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {missing.details.map((field) => {
        const { question, why, label, placeholder } = DETAILS[field];
        const value = answers.details[field] ?? "";
        return (
          <Question key={field} ask={question} why={heard ? "You didn’t say." : (why ?? "The card doesn’t say.")}>
            {field === "ownerName" ? (
              <PersonSelect label={label} people={people} value={value} onChange={(name) => setDetail(field, name)} />
            ) : (
              <Field label={label}>
                <Input value={value} placeholder={placeholder} autoComplete="off" onChange={(e) => setDetail(field, e.target.value)} />
              </Field>
            )}
          </Question>
        );
      })}

      {missing.ingredients.map((key) => {
        const ingredient = draft.ingredients.find((i) => i.key === key);
        if (!ingredient) return null;
        const answer = answers.ingredients[key];
        return (
          <Question key={key} ask={`How much ${ingredient.name}?`} why={heard ? "You didn’t say an amount." : "It’s on the card with no amount."}>
            <div className="grid grid-cols-2 gap-[0.75em]">
              <Field label="Amount" className="min-w-0">
                <Input value={answer?.quantity ?? ""} autoComplete="off" onChange={(e) => setAmount(key, ingredient.unit, { quantity: e.target.value })} />
              </Field>
              <Field label="Unit" className="min-w-0">
                <Input value={answer?.unit ?? ingredient.unit} autoComplete="off" onChange={(e) => setAmount(key, ingredient.unit, { unit: e.target.value })} />
              </Field>
            </div>
            <div className="mt-[0.5em]">
              <CheckNote reason={ingredient.uncertain} />
            </div>
          </Question>
        );
      })}

      {missing.steps.map(({ key, question }) => {
        const at = draft.steps.findIndex((s) => s.key === key);
        if (at < 0) return null;
        return (
          <Question key={key} ask={question} why={`Step ${at + 1} doesn’t say. Add it to the step below.`}>
            <Field label={`Step ${at + 1}`}>
              <Textarea
                rows={2}
                value={answers.steps[key] ?? draft.steps[at].text}
                onChange={(e) => setAnswers((a) => ({ ...a, steps: { ...a.steps, [key]: e.target.value } }))}
              />
            </Field>
          </Question>
        );
      })}

      <div className="flex flex-col-reverse gap-[0.5em] sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={() => onDone(draft)}>
          Skip all
        </Button>
        <Button type="submit">Continue to review</Button>
      </div>
    </form>
  );
}
