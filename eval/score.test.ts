import { describe, expect, it } from "vitest";

import { crossCheck } from "../src/lib/recipe/crosscheck";
import { emptyDraft, type RecipeDraft } from "../src/lib/models";
import real from "./real/truth.json";
import { readings, scoreDraft, scoreRealCard, type RealTruth, type Truth } from "./score";
import drawn from "./truth.json";

const step = (text: string, n: number) => ({ key: `s${n}`, text, uses: [] });

/** What a perfect scan of a real card would give. */
function perfect(t: RealTruth): RecipeDraft {
  return {
    ...emptyDraft(),
    title: readings(t.title)[0],
    ingredients: t.ingredients.map((i, n) => ({ key: String(n), quantity: "", unit: "", name: readings(i)[0], note: "" })),
    steps: t.steps.map((s, n) => step(readings(s)[0], n)),
    notes: t.anywhere.map((a) => readings(a)[0]).join(". "),
  };
}

describe.each(real as RealTruth[])("real card $id", (t) => {
  it("gives a perfect reading 100%", () => expect(scoreRealCard(t, perfect(t), []).misses).toEqual([]));
  it("notices any ingredient, step or remark left out", () => {
    for (const key of ["ingredients", "steps"] as const) {
      perfect(t)[key].forEach((_, n) => {
        const d = perfect(t);
        d[key].splice(n, 1);
        expect([key, n, scoreRealCard(t, d, []).misses.length > 0]).toEqual([key, n, true]);
      });
    }
    expect(scoreRealCard(t, { ...perfect(t), notes: "" }, []).misses.length).toBeGreaterThan(0);
  });
  it("notices a wrong amount and a made-up line", () => {
    const d = perfect(t);
    d.ingredients[0].name = d.ingredients[0].name.replace(/\d+/, "7");
    expect(scoreRealCard(t, d, []).misses).toHaveLength(1);
    const e = perfect(t);
    e.ingredients.push({ key: "x", quantity: "1", unit: "cup", name: "coconut", note: "" });
    e.steps.push(step("Sprinkle with coconut", 99));
    expect(scoreRealCard(t, e, []).misses).toHaveLength(2);
  });
  it("lets the app keep quiet only when nothing is lost", () => {
    const d = perfect(t);
    d.ingredients.splice(1, 1);
    const checked = crossCheck(d, t.card);
    const { misses } = scoreRealCard(t, checked.draft, checked.warnings);
    expect(misses.every((m) => m.flagged)).toBe(true);
  });
});

it("does not call a miss flagged because of an unrelated warning", () => {
  const t = drawn[0] as Truth;
  const d: RecipeDraft = {
    ...emptyDraft(),
    title: t.title,
    notes: t.notes,
    ingredients: t.ingredients.map((i, n) => ({ key: String(n), note: "", ...i })),
    steps: t.steps.map(step),
  };
  expect(scoreDraft(t, d, []).misses).toEqual([]);
  d.ingredients[3] = { ...d.ingredients[3], name: "sugar" };
  expect(scoreDraft(t, d, ["A second reading didn’t see the yield “Serves 6”"]).misses).toMatchObject([{ flagged: false }]);
  expect(scoreDraft(t, d, ["A second reading saw something that isn’t here: “salt, not sugar”"]).misses).toMatchObject([{ flagged: true }]);
});
