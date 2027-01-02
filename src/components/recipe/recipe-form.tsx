"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PlusIcon, ZoomInIcon } from "lucide-react";

import { saveNewRecipe, saveRecipeChanges } from "@/app/actions/recipes";
import { Heard } from "@/components/aloud/heard";
import { IngredientRow } from "@/components/recipe/ingredient-row";
import { PersonSelect } from "@/components/recipe/person-select";
import { StepRow } from "@/components/recipe/step-row";
import { CompareLines, linesToCheck } from "@/components/scan/compare-lines";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { PhotoDrop } from "@/components/ui/photo-drop";
import { PhotoViewer } from "@/components/ui/photos";
import { Working } from "@/components/ui/status";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  headingsOnce,
  moveRow,
  newKey,
  pickReading,
  removeRow,
  undoPick,
  type Category,
  type IngredientDraft,
  type Picked,
  type Reading,
  type RecipeDraft,
  type StepDraft,
} from "@/lib/models";
import { MAX_PHOTOS } from "@/lib/photo-limits";
import type { Editing } from "@/lib/recipe/save";
import type { Submitted } from "@/lib/recipe/submit";

const FAILED = "Your changes are still here. Check your connection and try again.";

const blankIngredient = (section?: string): IngredientDraft => ({ key: newKey(), section, quantity: "", unit: "", name: "", note: "" });

export type FormPhotos = {
  urls: string[];
  paths: string[];
  onAdd: (files: File[]) => Promise<{ added: number; problem?: string }>;
  /** Reads every photo again. Gets what is on the page now, to come back to if that doesn't work. */
  onReadAgain: (draft: RecipeDraft) => void;
};

export function RecipeForm({
  heading,
  initial,
  people,
  notice,
  photos,
  heard,
  editing,
  copyOf,
  cards = [],
  onSaved,
}: {
  heading?: string;
  initial: RecipeDraft;
  people: string[];
  notice?: React.ReactNode;
  photos?: FormPhotos;
  /** What someone said, for a recipe read aloud. Shown where a scan shows its photos. */
  heard?: string;
  /** The saved recipe being changed. Left out for a new one. */
  editing?: Editing;
  /** The id of the recipe this new one starts from. */
  copyOf?: string;
  /** Links to the photos already saved with it, to look at while changing it. */
  cards?: string[];
  onSaved: (id: string) => void;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<RecipeDraft>(() => ({ ...initial, ingredients: headingsOnce(initial.ingredients) }));
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [needsTitle, setNeedsTitle] = useState(false);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [newer, setNewer] = useState<{ by: string; openedAt: string }>();
  const [leaving, setLeaving] = useState(false);
  const [picks, setPicks] = useState<Picked[]>([]);
  const [comparing, setComparing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(0);
  const [photoProblem, setPhotoProblem] = useState<string>();
  const picker = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLInputElement>(null);
  const top = useRef<HTMLDivElement>(null);

  const set = (patch: Partial<RecipeDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const forgetPick = (key: string) => setPicks((all) => all.filter((p) => !p.keys.includes(key)));
  function pick(key: string, reading: Reading) {
    const result = pickReading(draft, key, reading);
    if (!result) return;
    setDraft(result.draft);
    setPicks((all) => [...all, result.picked]);
  }
  function undo(picked: Picked) {
    setDraft((d) => undoPick(d, picked));
    setPicks((all) => all.filter((p) => p !== picked));
  }
  const setIngredient = (key: string, patch: Partial<IngredientDraft>) => {
    forgetPick(key);
    setDraft((d) => ({ ...d, ingredients: d.ingredients.map((i) => (i.key === key ? { ...i, uncertain: null, ...patch } : i)) }));
  };
  const setStep = (key: string, patch: Partial<StepDraft>) =>
    setDraft((d) => ({ ...d, steps: d.steps.map((s) => (s.key === key ? { ...s, ...patch } : s)) }));
  const remove = (key: string) => {
    forgetPick(key);
    setDraft((d) => ({
      ...d,
      ingredients: removeRow(d.ingredients, key),
      steps: removeRow(d.steps, key).map((s) => ({ ...s, uses: s.uses.filter((u) => u !== key) })),
    }));
  };

  const text = (key: "prepTime" | "cookTime" | "makes" | "source", label: string, placeholder: string) => (
    <Field label={label} className="min-w-0">
      <Input value={draft[key]} placeholder={placeholder} autoComplete="off" onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );

  const current = (): RecipeDraft => ({
    ...draft,
    tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
    originalImagePaths: photos ? photos.paths : draft.originalImagePaths,
  });

  function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (files.length) void addPhotos(files);
  }

  async function addPhotos(files: File[]) {
    if (!photos) return;
    setAdding(true);
    const result = await photos.onAdd(files);
    setAdded((n) => n + result.added);
    setPhotoProblem(result.problem);
    setAdding(false);
  }

  async function save(openedAt = editing?.openedAt) {
    setError(undefined);
    setNewer(undefined);
    const missingTitle = !draft.title.trim();
    // The alert has to be on the page before it can be scrolled to.
    flushSync(() => setNeedsTitle(missingTitle));
    if (missingTitle) return top.current?.scrollIntoView();
    setSaving(true);
    const now = current();
    // Tags that someone took out stay out.
    const addTags = initial.tags.length === 0 && now.tags.length === 0;
    const sent = editing && openedAt ? saveRecipeChanges(now, { id: editing.id, openedAt }) : saveNewRecipe(now, { copyOf, addTags });
    const result = await sent.catch(() => ({ error: FAILED }) as Submitted);
    setSaving(false);
    if (result.id) return onSaved(result.id);
    flushSync(() => {
      if (result.newer) setNewer(result.newer);
      else if (result.deleted) setError("Someone deleted it while you were editing. An admin can bring it back.");
      else if (result.refused) setError("Only an admin or the person who added this recipe can change it.");
      else setError(("error" in result && result.error) || FAILED);
    });
    top.current?.scrollIntoView();
  }

  const openRecipe = editing?.id ?? copyOf;
  const toCheck = linesToCheck(draft).length;

  if (comparing && photos) {
    return (
      <CompareLines
        draft={draft}
        urls={photos.urls}
        onPick={pick}
        onChange={(key, patch) => {
          forgetPick(key);
          setDraft((d) => ({
            ...d,
            ingredients: d.ingredients.map((i) => (i.key === key ? { ...i, ...patch } : i)),
            steps: d.steps.map((s) => (s.key === key ? { ...s, ...patch } : s)),
          }));
        }}
        onDone={() => setComparing(false)}
      />
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-[1.75em]"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {heading && <h1 className="-mb-[0.3em] text-2xl font-semibold tracking-[-0.015em]">{heading}</h1>}
      <div ref={top} className="scroll-mt-4 empty:hidden">
        {needsTitle && (
          <Alert kind="error" title="Add a title before saving">
            <Button type="button" variant="outline" className="mt-3" onClick={() => title.current?.focus()}>
              Go to title
            </Button>
          </Alert>
        )}
        {error && (
          <Alert kind="error" title="We couldn’t save this recipe">
            <p>{error}</p>
          </Alert>
        )}
        {newer && editing && (
          <Alert kind="warning" title={`${newer.by} changed this recipe while you were editing`}>
            <p>
              Yours isn’t saved yet.{" "}
              <a href={`/recipes/${editing.id}`} target="_blank" className="focus-outline underline underline-offset-2">
                See their version
              </a>{" "}
              and add anything you want to keep, or save yours in its place.
            </p>
            <Button type="button" variant="outline" className="mt-3" onClick={() => void save(newer.openedAt)}>
              Save mine instead
            </Button>
          </Alert>
        )}
      </div>

      <div className={photos || heard || cards.length ? "grid items-start gap-[1.75em] lg:grid-cols-[14rem_minmax(0,1fr)]" : undefined}>
        {cards.length > 0 && (
          <div className="min-w-0 lg:sticky lg:top-4">
            <PhotoViewer urls={cards} />
          </div>
        )}
        {photos && (
          <div className="flex min-w-0 flex-col gap-[0.75em] lg:sticky lg:top-4">
            <input ref={picker} type="file" accept="image/*" multiple hidden onChange={pickPhoto} data-testid="add-photo" />
            <PhotoViewer urls={photos.urls} adding={adding} onAdd={photos.urls.length < MAX_PHOTOS ? () => picker.current?.click() : undefined} />
            <PhotoDrop disabled={adding || photos.urls.length >= MAX_PHOTOS} onDrop={(files) => void addPhotos(files)} />
            {adding && <Working>Adding your photo</Working>}
            {photoProblem && <Alert kind="warning" title={photoProblem} />}
            {added > 0 && (
              <Alert title={added === 1 ? "Photo added" : `${added} photos added`}>
                <p>It will be saved with the recipe. To fill in what it says, read all the photos again. That replaces what’s on this page.</p>
                <Button type="button" variant="outline" className="mt-3" disabled={adding} onClick={() => photos.onReadAgain(current())}>
                  Read again
                </Button>
              </Alert>
            )}
          </div>
        )}
        {heard && <Heard text={heard} className="lg:sticky lg:top-4" />}
        <div className="@container flex min-w-0 flex-col gap-[1.75em]">
          {notice}
          {photos && toCheck > 0 && (
            <Button type="button" variant="outline" className="h-auto! min-h-[max(2.5em,48px)] py-[0.4em] whitespace-normal sm:self-start" onClick={() => setComparing(true)}>
              <ZoomInIcon aria-hidden />
              Compare {toCheck} {toCheck === 1 ? "line" : "lines"} with the card
            </Button>
          )}

          <section className="flex flex-col gap-[1em]">
            <h2 className="text-lg leading-[1.3] font-semibold">Details</h2>
            <Field label="Title" error={needsTitle && "Every recipe needs a title."}>
              <Input
                ref={title}
                value={draft.title}
                autoComplete="off"
                onChange={(e) => {
                  set({ title: e.target.value });
                  setNeedsTitle(false);
                }}
              />
            </Field>
            <div className="grid gap-[1em] @[30rem]:grid-cols-2">
              <PersonSelect label="Whose recipe" people={people} value={draft.ownerName} onChange={(ownerName) => set({ ownerName })} />
              <Field label="Category">
                <NativeSelect value={draft.category} onChange={(e) => set({ category: e.target.value as Category })}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-x-[0.75em] gap-y-[1em] @[30rem]:grid-cols-3">
              {text("prepTime", "Prep", "15 min")}
              {text("cookTime", "Cook", "30–40 min")}
              <div className="col-span-2 @[30rem]:col-span-1">{text("makes", "Makes", "One 8×8 pan")}</div>
            </div>
            <div>
              <Field label="Tags">
                <Input value={tags} autoComplete="off" onChange={(e) => setTags(e.target.value)} />
              </Field>
              <p className="mt-[0.4em] text-sm text-muted-foreground">Separate with commas.</p>
            </div>
            {initial.source && text("source", "Where it came from", "")}
          </section>

          <section>
            <h2 className="mb-[0.5em] text-lg leading-[1.3] font-semibold">Ingredients</h2>
            {draft.ingredients.map((ing, at) => {
              const picked = picks.find((p) => p.keys.at(-1) === ing.key);
              return (
                <IngredientRow
                  key={ing.key}
                  ingredient={ing}
                  number={at + 1}
                  onChange={(patch) => setIngredient(ing.key, patch)}
                  onMove={(by) => set({ ingredients: moveRow(draft.ingredients, at, at + by) })}
                  onRemove={() => remove(ing.key)}
                  onPick={(reading) => pick(ing.key, reading)}
                  onUndo={picked && (() => undo(picked))}
                />
              );
            })}
            <div className="flex flex-wrap gap-[0.5em] border-t pt-[1em] max-sm:*:flex-auto">
              <Button type="button" variant="outline" onClick={() => set({ ingredients: [...draft.ingredients, blankIngredient()] })}>
                <PlusIcon aria-hidden />
                Add ingredient
              </Button>
              <Button type="button" variant="outline" onClick={() => set({ ingredients: [...draft.ingredients, blankIngredient("")] })}>
                <PlusIcon aria-hidden />
                Add section
              </Button>
            </div>
          </section>

          <section>
            <h2 className="mb-[0.5em] text-lg leading-[1.3] font-semibold">Steps</h2>
            {draft.steps.map((step, at) => (
              <StepRow
                key={step.key}
                step={step}
                number={at + 1}
                ingredients={draft.ingredients}
                earlier={draft.steps.slice(0, at)}
                onChange={(patch) => setStep(step.key, patch)}
                onRemove={() => remove(step.key)}
              />
            ))}
            <div className="border-t pt-[1em]">
              <Button
                type="button"
                variant="outline"
                className="max-sm:w-full"
                onClick={() => set({ steps: [...draft.steps, { key: newKey(), text: "", uses: draft.steps.slice(-1).map((s) => s.key) }] })}
              >
                <PlusIcon aria-hidden />
                Add step
              </Button>
            </div>
          </section>

          <section className="border-t pt-[1.25em]">
            <Field label="Side notes">
              <Textarea
                rows={3}
                value={draft.notes}
                placeholder="Tips or stories written on the card"
                onChange={(e) => set({ notes: e.target.value })}
              />
            </Field>
          </section>

          <div className="flex flex-col-reverse gap-[0.5em] border-t pt-[1.25em] sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => setLeaving(true)}>
              Cancel
            </Button>
            <Button type="submit">Save recipe</Button>
          </div>
        </div>
      </div>

      <Dialog open={leaving} onOpenChange={setLeaving}>
        <DialogContent title={editing ? "Discard your changes?" : copyOf ? "Discard this copy?" : "Discard this recipe?"}>
          <div className="flex flex-col gap-[0.5em] sm:flex-row-reverse">
            <DialogClose asChild>
              <Button type="button">Keep editing</Button>
            </DialogClose>
            <Button type="button" variant="outline" onClick={() => router.push(openRecipe ? `/recipes/${openRecipe}` : "/recipes")}>
              Discard
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={saving}>
        <DialogContent title="Saving your recipe">
          <Working>{editing ? `Saving ${draft.title.trim()}` : `Adding ${draft.title.trim()} to the library`}</Working>
        </DialogContent>
      </Dialog>
    </form>
  );
}
