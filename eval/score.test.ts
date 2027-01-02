import { describe, expect, it } from "vitest";

import { applyChanges } from "../src/lib/recipe/second-look";
import { groupPhotos } from "./cards";
import example from "./example.json";
import { perfectDraft, scoreDraft, type Truth } from "./score";

const t = example[0] as Truth;
const perfect = () => perfectDraft(t);
const step = (text: string) => ({ key: text, text, uses: [] });

describe("scoreDraft", () => {
  it("gives a perfect reading 100%", () => expect(scoreDraft(t, perfect(), []).misses).toEqual([]));

  it("notices any ingredient, step or remark left out", () => {
    for (const key of ["ingredients", "steps"] as const) {
      perfect()[key].forEach((_, n) => {
        const d = perfect();
        d[key].splice(n, 1);
        expect([key, n, scoreDraft(t, d, []).misses.length > 0]).toEqual([key, n, true]);
      });
    }
    expect(scoreDraft(t, { ...perfect(), notes: "" }, []).misses.length).toBeGreaterThan(0);
  });

  it("notices a wrong amount, a wrong unit and a made-up line", () => {
    for (const [from, to] of [["2", "7"], ["tsp", "cup"]]) {
      const d = perfect();
      d.ingredients[2].name = d.ingredients[2].name.replace(from, to);
      expect(scoreDraft(t, d, []).misses).toMatchObject([{ kind: "reading" }]);
    }
    const e = perfect();
    e.ingredients.push({ key: "x", quantity: "1", unit: "cup", name: "coconut", note: "" });
    e.steps.push(step("Sprinkle with coconut"));
    expect(scoreDraft(t, e, []).misses).toMatchObject([{ kind: "reading" }, { kind: "reading" }]);
  });

  it("takes one line split into two ingredients", () => {
    const d = perfect();
    d.ingredients.splice(1, 1, { ...d.ingredients[1], name: "1 cup sugar" }, { ...d.ingredients[1], name: "1 cup flour" });
    expect(scoreDraft(t, d, []).misses).toEqual([]);
  });

  it("tells moved words from misread ones", () => {
    const moved = perfect();
    moved.steps[4].text = "On top put peaches";
    expect(scoreDraft(t, moved, []).misses).toMatchObject([{ kind: "wording" }]);
    const misread = perfect();
    misread.steps[4].text = "Put peaches in top";
    expect(scoreDraft(t, misread, []).misses[0]).toMatchObject({ kind: "reading" });
    const swapped = perfect();
    swapped.steps[5].text = "bake 1 hour 350";
    expect(scoreDraft(t, swapped, []).misses).toMatchObject([{ kind: "reading" }]);
  });

  it("wants a question where the photo cuts a line off", () => {
    const last = t.steps.length - 1;
    const guessed = perfect();
    guessed.steps[last] = step("Serve warm with ice cream");
    expect(scoreDraft(t, guessed, []).misses).toHaveLength(2);
    guessed.steps[last] = { ...guessed.steps[last], uncertain: "The photo cuts off the rest." } as (typeof guessed.steps)[number];
    expect(scoreDraft(t, guessed, []).misses).toEqual([]);
  });

  it("does not call a miss flagged because of an unrelated warning", () => {
    const d = perfect();
    d.ingredients[3].name = "3/4 cup cream";
    expect(scoreDraft(t, d, ["A second reading didn’t see the yield “Serves 6”"]).misses).toMatchObject([{ flagged: false }]);
    expect(scoreDraft(t, d, ["A second reading saw something that isn’t here: “milk, not cream”"]).misses).toMatchObject([{ flagged: true }]);
  });

  it("counts a line that the second look removed as flagged", () => {
    const d = perfect();
    d.ingredients.push({ key: "x", quantity: "1", unit: "cup", name: "coconut", note: "" });
    const row = { section: null, quantity: "", unit: "", name: "", brand: "", note: "", step: -1 };
    const checked = applyChanges(d, { details: [], ingredients: [{ ...row, at: d.ingredients.length - 1, change: "remove" }], steps: [] });
    expect(scoreDraft(t, checked.draft, checked.warnings).misses).toMatchObject([{ flagged: true }]);
  });
});

describe("groupPhotos", () => {
  const pie = { ...t, id: "pie" };
  it("puts the front and back of a card together, and a second set on its own", () => {
    const files = ["truth.json", "pie.glare.2.jpg", "pie.2.jpg", "pie.1.jpg", "pie.glare.1.jpg"];
    expect(groupPhotos(files, [pie]).map((c) => c.photos)).toEqual([["pie.1.jpg", "pie.2.jpg"], ["pie.glare.1.jpg", "pie.glare.2.jpg"]]);
  });
  it("refuses a photo with no answer, or an answer with no photo", () => {
    expect(() => groupPhotos(["cake.jpg"], [pie])).toThrow("cake.jpg");
    expect(() => groupPhotos([], [pie])).toThrow("pie");
  });
});
