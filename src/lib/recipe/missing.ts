import type { IngredientDraft, RecipeDraft, StepDraft } from "@/lib/models";

export type DetailField = "title" | "ownerName" | "makes" | "prepTime" | "cookTime";

export type MissingInfo = {
  details: DetailField[];
  ingredients: string[];
  steps: { key: string; question: string }[];
};

export type MissingAnswers = {
  details: Partial<Record<DetailField, string>>;
  ingredients: Record<string, { quantity: string; unit: string }>;
  steps: Record<string, string>;
};

const DETAIL_FIELDS: DetailField[] = ["title", "ownerName", "makes", "prepTime", "cookTime"];

export function findMissing(
  draft: RecipeDraft,
  hints: { ingredientsNeedingAmount: string[]; stepQuestions: { key: string; question: string }[] },
): MissingInfo {
  const needsAmount = new Set(hints.ingredientsNeedingAmount);
  return {
    details: DETAIL_FIELDS.filter((f) => !draft[f].trim()),
    ingredients: draft.ingredients.filter((i) => needsAmount.has(i.key) && !i.quantity.trim()).map((i) => i.key),
    steps: hints.stepQuestions.filter((q) => q.question.trim() && draft.steps.some((s) => s.key === q.key)),
  };
}

export function hasMissing(m: MissingInfo) {
  return m.details.length + m.ingredients.length + m.steps.length > 0;
}

export function applyAnswers(draft: RecipeDraft, answers: MissingAnswers): RecipeDraft {
  const next = { ...draft };
  for (const f of DETAIL_FIELDS) {
    const value = answers.details[f]?.trim();
    if (value) next[f] = value;
  }
  next.ingredients = draft.ingredients.map((i): IngredientDraft => {
    const a = answers.ingredients[i.key];
    if (!a?.quantity.trim() && !a?.unit.trim()) return i;
    return { ...i, quantity: a.quantity.trim() || i.quantity, unit: a.unit.trim() || i.unit, uncertain: null };
  });
  next.steps = draft.steps.map((s): StepDraft => {
    const text = answers.steps[s.key]?.trim();
    return text && text !== s.text ? { ...s, text, uncertain: null } : s;
  });
  return next;
}
