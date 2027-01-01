"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronUpIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { deleteRecipe, saveRecipe, type SaveResult } from "@/app/actions/recipes";
import { Back, RowText } from "@/components/back";
import { PEOPLE, peopleText, Stepper } from "@/components/recipe/people-picker";
import { Sure } from "@/components/sure";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  headingsOnce,
  ingredientLine,
  move,
  moveStep,
  newKey,
  removeRow,
  type IngredientDraft,
  type RecipeDraft,
  type StepDraft,
} from "@/lib/models";
import { makesWhat, TASTES, tastesOf } from "@/lib/recipe/facts";
import type { Editing } from "@/lib/recipe/save";

type Props = {
  title: string;
  initial: RecipeDraft;
  /** Leave out for a new recipe. */
  editing?: Editing;
  people: string[];
  canDelete?: boolean;
  cancelHref: string;
  notice?: React.ReactNode;
  /** Goes under the details: changing the photo. */
  photo?: React.ReactNode;
  /** Called with every change, so the page can keep unsaved work. */
  onChange?: (draft: RecipeDraft) => void;
  onSaved?: (id: string, draft: RecipeDraft) => void;
  /** Stay on this page after saving instead of opening the recipe. */
  stays?: boolean;
  onCancel?: () => void;
};

const blank = (i: IngredientDraft) => !ingredientLine(i).trim();
const FIRST_MEALS = ["Breakfast", "Main", "Side", "Soup", "Dessert"];

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-2 font-bold">
      {label}
      {hint && <span className="-mt-1 text-[1rem] font-normal text-muted-foreground">{hint}</span>}
      <span className="font-normal">{children}</span>
    </label>
  );
}

function Chip({ on, kind, name, onPick, children }: { on: boolean; kind: "radio" | "checkbox"; name: string; onPick: () => void; children: React.ReactNode }) {
  return (
    <label className="chip group">
      <input type={kind} name={name} checked={on} onChange={onPick} className="sr-only" />
      <CheckIcon aria-hidden className="hidden size-[22px] stroke-3 group-has-checked:block" />
      {children}
    </label>
  );
}

export function RecipeEditor({ title, initial, editing, people, canDelete, cancelHref, notice, photo, onChange, onSaved, stays, onCancel }: Props) {
  const [draft, setDraft] = useState<RecipeDraft>(() => ({
    ...initial,
    // The empty rows a new recipe starts with are not things to show.
    ingredients: headingsOnce(initial.ingredients.filter((i) => !blank(i))),
    steps: headingsOnce(initial.steps.filter((x) => x.text.trim())),
  }));
  /** The ingredient or step being changed. It fills the page. */
  const [open, setOpen] = useState<{ kind: "ingredient" | "step"; key: string } | null>(null);
  const [allMeals, setAllMeals] = useState(false);
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const was = useRef(0);
  const checks = useRef<HTMLDivElement>(null);
  const recipeId = editing?.id;
  const [error, setError] = useState<string | null>(null);
  const [newer, setNewer] = useState<SaveResult["newer"]>();
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const [untouched] = useState(draft);
  const dirty = draft !== untouched;
  useEffect(() => {
    if (draft !== untouched) onChange?.(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a change someone made counts
  }, [draft]);

  // New recipes are kept as they are typed. Changes to an old one are not, so leaving asks first.
  const asks = dirty && !onChange && !pending;
  useEffect(() => {
    if (!asks) return;
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("a[href]");
      if (!a || a.getAttribute("target") || (e.target as Element).closest("[role=dialog]")) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTo(a.getAttribute("href"));
    };
    const close = (e: BeforeUnloadEvent) => e.preventDefault();
    document.addEventListener("click", click, true);
    window.addEventListener("beforeunload", close);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("beforeunload", close);
    };
  }, [asks]);

  const show = (next: typeof open) => {
    if (next) was.current = window.scrollY;
    // A row left empty was not wanted.
    else if (open) setDraft((d) => ({ ...d, ingredients: d.ingredients.filter((i) => !blank(i)), steps: d.steps.filter((x) => x.text.trim()) }));
    setOpen(next);
    requestAnimationFrame(() => window.scrollTo(0, next ? 0 : was.current));
  };

  const set = <K extends keyof RecipeDraft>(k: K, v: RecipeDraft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const setIngredient = (key: string, patch: Partial<IngredientDraft>) =>
    set(
      "ingredients",
      draft.ingredients.map((i) => (i.key === key ? { ...i, ...patch, uncertain: null } : i)),
    );
  const setStep = (key: string, patch: Partial<StepDraft>) =>
    set(
      "steps",
      draft.steps.map((s) => (s.key === key ? { ...s, ...patch, uncertain: null } : s)),
    );

  const removeIngredient = (key: string) =>
    setDraft((d) => ({
      ...d,
      ingredients: removeRow(d.ingredients, key),
      steps: d.steps.map((s) => ({ ...s, uses: s.uses.filter((u) => u !== key) })),
    }));
  const removeStep = (key: string) =>
    setDraft((d) => ({
      ...d,
      steps: removeRow(d.steps, key).map((s) => ({ ...s, uses: s.uses.filter((u) => u !== key) })),
    }));

  const unsure = [...draft.ingredients, ...draft.steps].filter((x) => x.uncertain);
  const submit = (openedAt = editing?.openedAt) => {
    if (unsure.length) {
      // Never save a guess quietly.
      checks.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      checks.current?.focus({ preventScroll: true });
      return;
    }
    setError(null);
    setNewer(undefined);
    startTransition(async () => {
      const final = draft;
      const over = editing && openedAt ? { id: editing.id, openedAt } : undefined;
      const result = await saveRecipe(final, over).catch((): SaveResult => ({ error: "We could not reach the app. Your changes are still here." }));
      if (result?.newer) setNewer(result.newer);
      else if (result?.error) setError(result.error);
      else if (result?.id) {
        onSaved?.(result.id, final);
        if (!stays) router.push(`/recipes/${result.id}`);
      }
    });
  };



  // ---- One ingredient or one step
  const ing = open?.kind === "ingredient" && draft.ingredients.find((i) => i.key === open.key);
  const step = open?.kind === "step" && draft.steps.find((x) => x.key === open.key);
  if (ing || step) {
    const at = ing ? draft.ingredients.indexOf(ing) : draft.steps.indexOf(step as StepDraft);
    const count = ing ? draft.ingredients.length : draft.steps.length;
    const shift = (by: number) => (ing ? set("ingredients", move(draft.ingredients, at, at + by)) : set("steps", moveStep(draft.steps, at, at + by)));
    const heading = (ing || (step as StepDraft)).section ?? "";
    const setHeading = (v: string) => (ing ? setIngredient(ing.key, { section: v || null }) : setStep((step as StepDraft).key, { section: v || null }));
    return (
      <div data-whole-page className="flex min-h-[calc(100svh-24px)] flex-col gap-6">
        <Button type="button" variant="outline" className="self-start pl-4" onClick={() => show(null)}>
          <ChevronLeftIcon />
          Back
        </Button>
        <h1 className="text-4xl font-bold tracking-[-0.02em]">{ing ? "Ingredient" : `Step ${at + 1}`}</h1>
        {ing && (
          <>
            <Field label="What is it?">
              <Input value={ing.name} onChange={(e) => setIngredient(ing.key, { name: e.target.value })} autoFocus={!ing.name} />
            </Field>
            <div className="flex gap-3">
              <Field label="Amount">
                <Input value={ing.quantity} onChange={(e) => setIngredient(ing.key, { quantity: e.target.value })} placeholder="1 1/2" />
              </Field>
              <Field label="Cups, cans…">
                <Input value={ing.unit} onChange={(e) => setIngredient(ing.key, { unit: e.target.value })} />
              </Field>
            </div>
            <Field label="Brand, if it matters">
              <Input value={ing.brand ?? ""} onChange={(e) => setIngredient(ing.key, { brand: e.target.value })} />
            </Field>
            <Field label="Note">
              <Input value={ing.note} onChange={(e) => setIngredient(ing.key, { note: e.target.value })} placeholder="Chopped, drained…" />
            </Field>
          </>
        )}
        {step && (
          <>
            <Field label="What do you do?">
              <Textarea value={step.text} onChange={(e) => setStep(step.key, { text: e.target.value })} className="min-h-40" autoFocus={!step.text} />
            </Field>
            {draft.ingredients.length > 0 && (
              <fieldset>
                <legend className="mb-3 font-bold">What goes in at this step?</legend>
                <div className="flex flex-wrap gap-x-2 gap-y-3">
                  {draft.ingredients
                    .filter((i) => i.name.trim())
                    .map((i) => {
                      const on = step.uses.includes(i.key);
                      return (
                        <Chip key={i.key} kind="checkbox" name="uses" on={on} onPick={() => setStep(step.key, { uses: on ? step.uses.filter((u) => u !== i.key) : [...step.uses, i.key] })}>
                          {i.name}
                        </Chip>
                      );
                    })}
                </div>
              </fieldset>
            )}
          </>
        )}
        <Field label="Heading above it, if it needs one" hint="Like “For the crust”">
          <Input value={heading} onChange={(e) => setHeading(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" className="flex-1 whitespace-nowrap" disabled={at === 0} onClick={() => shift(-1)}>
            <ChevronUpIcon />
            Move up
          </Button>
          <Button type="button" variant="outline" className="flex-1 whitespace-nowrap" disabled={at === count - 1} onClick={() => shift(1)}>
            <ChevronDownIcon />
            Move down
          </Button>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            if (ing) removeIngredient(ing.key);
            else removeStep((step as StepDraft).key);
            show(null);
          }}
        >
          <Trash2Icon />
          {ing ? "Take it off the list" : "Take this step out"}
        </Button>
        <div className="sticky bottom-0 -mx-6 mt-auto border-t bg-background px-6 pt-4 pb-5">
          <Button type="button" onClick={() => show(null)}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  // ---- The whole recipe
  const size = makesWhat(draft.makes);
  const feeds = size.people != null || !size.text;
  const other = draft.tags.filter((t) => !TASTES.some((x) => x.toLowerCase() === t.toLowerCase()));
  const tastes = tastesOf(draft.tags);
  const meals = allMeals || !FIRST_MEALS.includes(draft.category) ? CATEGORIES : CATEGORIES.filter((c) => FIRST_MEALS.includes(c));
  const addIngredient = () => {
    const key = newKey();
    set("ingredients", [...draft.ingredients, { key, quantity: "", unit: "", name: "", note: "" }]);
    show({ kind: "ingredient", key });
  };
  const addStep = () => {
    const key = newKey();
    const before = draft.steps.at(-1);
    set("steps", [...draft.steps, { key, text: "", uses: before ? [before.key] : [] }]);
    show({ kind: "step", key });
  };

  return (
    <form
      className="flex flex-col gap-8"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        // Enter in a one-line box would save a half-written recipe. It goes to the next box instead.
        if (e.key !== "Enter" || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        const boxes = [...e.currentTarget.querySelectorAll<HTMLElement>("input:not([type=checkbox], [type=radio]), textarea")];
        boxes[boxes.indexOf(e.target) + 1]?.focus();
      }}
    >
      {!onCancel && <Back href={cancelHref}>Leave</Back>}
      <h1 className="text-4xl font-bold tracking-[-0.02em]">{title}</h1>
      {notice}

      {unsure.length > 0 && (
        <div ref={checks} tabIndex={-1} className="flex scroll-mt-4 flex-col gap-3 outline-none">
          <h2 className="text-2xl font-bold tracking-[-0.015em]">{unsure.length === 1 ? "Check this one thing" : `Check these ${unsure.length} things`}</h2>
          {unsure.map((x) => {
            const isStep = "text" in x;
            return (
              <Alert key={x.key} title={isStep ? x.text || "Empty step" : ingredientLine(x) || "Empty ingredient"}>
                <p className="text-muted-foreground">{x.uncertain![0].toUpperCase() + x.uncertain!.slice(1)}</p>
                <div className="flex flex-wrap gap-3">
                  <Button type="button" variant="outline" className="flex-1 whitespace-nowrap" onClick={() => (isStep ? setStep(x.key, {}) : setIngredient(x.key, {}))}>
                    It is right
                  </Button>
                  <Button type="button" variant="outline" className="flex-1 whitespace-nowrap" onClick={() => show({ kind: isStep ? "step" : "ingredient", key: x.key })}>
                    Change it
                  </Button>
                </div>
              </Alert>
            );
          })}
        </div>
      )}

      <section className="flex flex-col gap-6">
        <Field label="Name">
          <Input value={draft.title} onChange={(e) => set("title", e.target.value)} required />
        </Field>
        <Field label="Whose recipe is it?">
          <Input list="people-list" value={draft.ownerName} onChange={(e) => set("ownerName", e.target.value)} autoComplete="off" />
        </Field>
        <datalist id="people-list">
          {people.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{feeds ? "How many does it feed?" : "How much does it make?"}</h2>
          {feeds ? (
            <Stepper label="How many it feeds" text={size.people ? peopleText(size.people) : "Not sure"} options={PEOPLE} value={size.people ?? 3} onPick={(v) => set("makes", `Serves ${v}`)} />
          ) : (
            <Input aria-label="How much it makes" value={draft.makes} onChange={(e) => set("makes", e.target.value)} />
          )}
          <Button type="button" variant="ghost" className="self-start px-0" onClick={() => set("makes", feeds ? "12 " : "")}>
            {feeds ? "It makes rolls, a loaf or a pan" : "Count people instead"}
          </Button>
        </div>
        <Field label="Time to get ready">
          <Input value={draft.prepTime} onChange={(e) => set("prepTime", e.target.value)} placeholder="20 minutes" />
        </Field>
        <Field label="Time to cook">
          <Input value={draft.cookTime} onChange={(e) => set("cookTime", e.target.value)} placeholder="1 hour" />
        </Field>
        {photo}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold tracking-[-0.015em]">Ingredients</h2>
        {draft.ingredients.length > 0 && <p className="text-muted-foreground">Tap one to change it.</p>}
        {draft.ingredients.map((i) => (
          <div key={i.key} className="flex flex-col gap-2">
            {i.section && <h3 className="pt-2 font-bold">{i.section}</h3>}
            <Button type="button" variant="row" onClick={() => show({ kind: "ingredient", key: i.key })}>
              <RowText>{ingredientLine(i)}</RowText>
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={addIngredient}>
          <PlusIcon />
          Add an ingredient
        </Button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-bold tracking-[-0.015em]">Steps</h2>
        {draft.steps.length > 0 && <p className="text-muted-foreground">Tap one to change it.</p>}
        {draft.steps.map((x, n) => (
          <div key={x.key} className="flex flex-col gap-2">
            {x.section && <h3 className="pt-2 font-bold">{x.section}</h3>}
            <Button type="button" variant="row" onClick={() => show({ kind: "step", key: x.key })}>
              <span className="w-5 shrink-0 font-bold">{n + 1}</span>
              <RowText>{x.text}</RowText>
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" onClick={addStep}>
          <PlusIcon />
          Add a step
        </Button>
      </section>

      <Field label="Notes">
        <Textarea value={draft.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Tips, swaps, or the story behind it" />
      </Field>

      <fieldset>
        <legend className="mb-3 font-bold">Meal</legend>
        <div className="flex flex-wrap gap-x-2 gap-y-3">
          {meals.map((c) => (
            <Chip key={c} kind="radio" name="meal" on={draft.category === c} onPick={() => set("category", c)}>
              {c}
            </Chip>
          ))}
          {meals.length < CATEGORIES.length && (
            <button type="button" className="chip" onClick={() => setAllMeals(true)}>
              More
            </button>
          )}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-3 font-bold">Taste</legend>
        <div className="flex flex-wrap gap-x-2 gap-y-3">
          {TASTES.map((t) => {
            const on = tastes.includes(t);
            return (
              <Chip key={t} kind="checkbox" name="taste" on={on} onPick={() => set("tags", [...(on ? tastes.filter((x) => x !== t) : [...tastes, t]), ...other])}>
                {t}
              </Chip>
            );
          })}
        </div>
      </fieldset>

      <Field label="Where it came from, if you know">
        <Input value={draft.source} onChange={(e) => set("source", e.target.value)} placeholder="A book, a magazine, a friend" />
      </Field>

      <div className="flex flex-col gap-3">
        {error && (
          <Alert kind="error" title="Not saved yet">
            <p className="text-muted-foreground">{error}</p>
          </Alert>
        )}
        {newer && (
          <Alert kind="warning" title={`${newer.by} changed this too`}>
            <p className="text-muted-foreground">Yours is not saved yet. Look at theirs first, or keep yours.</p>
            <Button asChild variant="outline">
              <a href={`/recipes/${recipeId}`} target="_blank">
                See {newer.by}’s version
              </a>
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={() => submit(newer.openedAt)}>
              Keep mine
            </Button>
          </Alert>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : error ? "Try again" : "Save recipe"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Back to the photos
          </Button>
        )}
        {canDelete && recipeId && (
          <Sure title={`Delete ${draft.title || "this recipe"}?`} text="It goes away for everyone. The person who runs the app can bring it back." yes="Delete it" no="Keep it" onYes={() => deleteRecipe(recipeId)}>
            <Button type="button" variant="outline">
              <Trash2Icon />
              Delete recipe
            </Button>
          </Sure>
        )}
      </div>

      <Dialog open={leaveTo != null} onOpenChange={(o) => !o && setLeaveTo(null)}>
        <DialogContent showCloseButton={false}>
          <DialogTitle>Leave without saving?</DialogTitle>
          <DialogDescription>Your changes to this recipe will be lost.</DialogDescription>
          <Button type="button" variant="outline" onClick={() => setLeaveTo(null)}>
            Stay here
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push(leaveTo!)}>
            Leave
          </Button>
        </DialogContent>
      </Dialog>
    </form>
  );
}
