import { ingredientLine, newKey, removeRow, sameWords, type IngredientDraft, type Reading, type RecipeDraft } from "./draft";

/** A picked reading. `keys` are the lines it put in place of `before`. */
export type Picked = { before: IngredientDraft; keys: string[] };

/** The readings worth offering: each one has lines, and says something the recipe doesn't say already. */
export function usableReadings(readings: Reading[], now: IngredientDraft): Reading[] {
  const text = (lines: Reading["lines"]) => lines.map(ingredientLine).join("\n");
  return readings
    .filter(({ label, lines }) => label.trim() && lines.length > 0 && lines.every((l) => l.name.trim()) && !sameWords(text(lines), text([now])))
    .slice(0, 3);
}

/** Puts a reading's lines in place of the line in doubt, in the list and in the steps that use it. */
export function pickReading(draft: RecipeDraft, key: string, { lines }: Reading): { draft: RecipeDraft; picked: Picked } | undefined {
  const before = draft.ingredients.find((i) => i.key === key);
  if (!before || !lines.length) return;
  const rows = lines.map(
    (line, n): IngredientDraft => ({
      ...line,
      key: n ? newKey() : key,
      section: n ? null : before.section,
      originalText: before.originalText,
    }),
  );
  const keys = rows.map((r) => r.key);
  return {
    draft: {
      ...draft,
      ingredients: draft.ingredients.flatMap((i) => (i.key === key ? rows : i)),
      steps: draft.steps.map((s) => ({ ...s, uses: s.uses.flatMap((u) => (u === key ? keys : u)) })),
    },
    picked: { before, keys },
  };
}

export function undoPick(draft: RecipeDraft, { before, keys: [first, ...added] }: Picked): RecipeDraft {
  return {
    ...draft,
    ingredients: added.reduce(removeRow, draft.ingredients).map((i) => (i.key === first ? { ...before, section: i.section } : i)),
    steps: draft.steps.map((s) => ({ ...s, uses: s.uses.filter((u) => !added.includes(u)) })),
  };
}
