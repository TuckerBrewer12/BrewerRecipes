import { z } from "zod";

import { ingredientLine, newKey, type IngredientDraft, type RecipeDraft, type StepDraft } from "../models";

const DETAILS = ["title", "ownerName", "makes", "prepTime", "cookTime", "source", "notes"] as const;
const LABELS = { title: "title", ownerName: "person", makes: "yield", prepTime: "prep time", cookTime: "cook time", source: "source", notes: "side notes" };

const at = z.number().int().describe("The line's 'at'. For 'add', the line it goes after, or -1 to go first.");
const change = z.enum(["replace", "remove", "add"]);

/** What a second look at the photos would change in a recipe that was just read from them. */
export const changesSchema = z.object({
  details: z.array(z.object({ field: z.enum(DETAILS), value: z.string().describe("What the card says. Empty if it says nothing.") })),
  ingredients: z.array(
    z.object({
      at,
      change,
      section: z.string().nullable(),
      quantity: z.string(),
      unit: z.string(),
      name: z.string(),
      brand: z.string(),
      note: z.string(),
      step: z.number().int().describe("For 'add', the 'at' of the step it goes into, or -1."),
    }),
  ),
  steps: z.array(z.object({ at, change, text: z.string() })),
});
export type Changes = z.infer<typeof changesSchema>;

export const NOT_FOUND = "a second look didn’t find this on the card";
export const ADDED = "only a second look found this";
const was = (before: string) => `first read as “${before}”`;

const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}/]+/gu, " ").trim();
const same = (a: string, b: string) => plain(a) === plain(b);

/** The recipe as the second look gets it, with each line numbered. */
export function forSecondLook(draft: RecipeDraft) {
  return {
    ...Object.fromEntries(DETAILS.map((field) => [field, draft[field]])),
    ingredients: draft.ingredients.map(({ section, quantity, unit, name, brand, note }, at) => ({ at, section, quantity, unit, name, brand, note })),
    steps: draft.steps.map(({ text }, at) => ({ at, text })),
  };
}

/** Puts each row where it goes. A row that should be removed stays, marked, so a person decides. */
function applyTo<T extends { key: string }, C extends { at: number; change: Changes["steps"][number]["change"] }>(
  rows: T[],
  changes: C[],
  { replace, remove, add }: { replace: (row: T, c: C) => T; remove: (row: T) => T; add: (c: C) => T },
): T[] {
  const addedAfter = (at: number) => changes.filter((c) => c.change === "add" && c.at === at).map(add);
  return [
    ...addedAfter(-1),
    ...rows.flatMap((row, at) => {
      const c = changes.find((c) => c.at === at && c.change !== "add");
      return [!c ? row : c.change === "remove" ? remove(row) : replace(row, c), ...addedAfter(at)];
    }),
  ];
}

/** Makes the changes, and marks each one for a person to check. */
export function applyChanges(draft: RecipeDraft, changes: Changes): { draft: RecipeDraft; warnings: string[] } {
  const next = { ...draft };
  const warnings: string[] = [];
  for (const { field, value } of changes.details) {
    if (same(draft[field], value)) continue;
    next[field] = value.trim();
    const label = LABELS[field];
    if (!value.trim()) {
      next[field] = draft[field];
      warnings.push(`A second look didn’t find the ${label} “${draft[field]}” on the card`);
      continue;
    }
    warnings.push(draft[field].trim() ? `The ${label} was first read as “${draft[field]}”` : `Only a second look found the ${label} “${value.trim()}”`);
  }

  const intoStep = new Map<string, string[]>();
  next.ingredients = applyTo(draft.ingredients, changes.ingredients, {
    replace: (row, { section, quantity, unit, name, brand, note }): IngredientDraft => {
      const now = { ...row, section, quantity, unit, name, brand, note };
      if (!name.trim() || same(ingredientLine(row), ingredientLine(now))) return row;
      const { quantity: q, unit: u, name: n, brand: b, note: t } = row;
      return {
        ...now,
        originalText: ingredientLine(now),
        uncertain: "changed by a second look",
        readings: [{ label: `Use “${ingredientLine(row)}”`, lines: [{ quantity: q, unit: u, name: n, brand: b, note: t }] }],
      };
    },
    remove: (row) => ({ ...row, uncertain: NOT_FOUND }),
    add: ({ section, quantity, unit, name, brand, note, step }): IngredientDraft => {
      const row = { key: newKey(), section, quantity, unit, name, brand, note, uncertain: ADDED };
      const into = draft.steps[step]?.key;
      if (into) intoStep.set(into, [...(intoStep.get(into) ?? []), row.key]);
      return { ...row, originalText: ingredientLine(row) };
    },
  }).filter((row) => row.name.trim());

  next.steps = applyTo(draft.steps, changes.steps, {
    replace: (row, { text }): StepDraft => (!text.trim() || same(row.text, text) ? row : { ...row, text: text.trim(), uncertain: was(row.text) }),
    remove: (row) => ({ ...row, uncertain: NOT_FOUND }),
    add: ({ text }): StepDraft => ({ key: newKey(), text: text.trim(), uses: [], uncertain: ADDED }),
  }).filter((row) => row.text.trim());

  // A new step goes on with the one before it, and whatever went on with that one now goes on with the new step.
  const known = new Set(draft.steps.map((s) => s.key));
  next.steps.forEach((step, n) => {
    const before = next.steps[n - 1];
    if (known.has(step.key) || !before) return;
    next.steps = next.steps.map((s, m) => (m > n && s.uses.includes(before.key) ? { ...s, uses: s.uses.map((u) => (u === before.key ? step.key : u)) } : s));
    next.steps[n] = { ...step, uses: [before.key] };
  });
  next.steps = next.steps.map((s) => (intoStep.has(s.key) ? { ...s, uses: [...s.uses, ...intoStep.get(s.key)!] } : s));

  return { draft: next, warnings };
}
