import { describe, expect, it } from "vitest";

import { layoutGrid } from "./grid";

describe("layoutGrid", () => {
  it("lays out the espresso brownies like the reference card", () => {
    const ing = ["butter", "sugar", "vanilla", "espresso", "eggs", "flour", "cocoa", "soda", "salt"];
    const g = layoutGrid({
      ingredientIds: ing,
      steps: [
        { id: "s1", number: 1, text: "Butter and flour a pan", ingredientIds: [], stepIds: [] },
        { id: "s2", number: 2, text: "Preheat", ingredientIds: [], stepIds: [] },
        { id: "s3", number: 3, text: "Melt", ingredientIds: ["butter"], stepIds: [] },
        { id: "s4", number: 4, text: "Mix", ingredientIds: ["sugar", "vanilla", "espresso"], stepIds: ["s3"] },
        { id: "s5", number: 5, text: "Mix", ingredientIds: ["eggs"], stepIds: ["s4"] },
        { id: "s6", number: 6, text: "Fold in", ingredientIds: ["flour", "cocoa", "soda", "salt"], stepIds: ["s5"] },
        { id: "s7", number: 7, text: "Bake", ingredientIds: [], stepIds: ["s6"] },
      ],
    });
    expect(g.ingredientIds).toEqual(ing);
    expect(g.setup.map((s) => s.stepId)).toEqual(["s1", "s2"]);
    expect(g.columns).toBe(5);
    const byId = Object.fromEntries(g.cells.map((c) => [c.stepId, c]));
    expect(byId.s3).toMatchObject({ col: 1, rowStart: 0, rowEnd: 0 });
    expect(byId.s4).toMatchObject({ col: 2, rowStart: 0, rowEnd: 3 });
    expect(byId.s5).toMatchObject({ col: 3, rowStart: 0, rowEnd: 4 });
    expect(byId.s6).toMatchObject({ col: 4, rowStart: 0, rowEnd: 8 });
    expect(byId.s7).toMatchObject({ col: 5, rowStart: 0, rowEnd: 8 });
  });

  it("draws a later step with no links after the steps before it", () => {
    const g = layoutGrid({
      ingredientIds: ["flour", "butter"],
      steps: [
        { id: "a", number: 1, text: "Mix", ingredientIds: ["flour", "butter"], stepIds: [] },
        { id: "b", number: 2, text: "Bake 30 minutes", ingredientIds: [], stepIds: [] },
        { id: "c", number: 3, text: "Cool", ingredientIds: [], stepIds: ["b"] },
      ],
    });
    expect(g.setup).toEqual([]);
    expect(g.cells.map((c) => [c.stepId, c.col, c.rowStart, c.rowEnd])).toEqual([["a", 1, 0, 1], ["b", 2, 0, 1], ["c", 3, 0, 1]]);
  });

  it("puts parallel branches side by side without overlapping", () => {
    const g = layoutGrid({
      ingredientIds: ["a", "b", "c", "d"],
      steps: [
        { id: "x", number: 1, text: "Mix wet", ingredientIds: ["a", "b"], stepIds: [] },
        { id: "y", number: 2, text: "Mix dry", ingredientIds: ["c", "d"], stepIds: [] },
        { id: "z", number: 3, text: "Combine", ingredientIds: [], stepIds: ["x", "y"] },
      ],
    });
    const byId = Object.fromEntries(g.cells.map((c) => [c.stepId, c]));
    expect(byId.x.col).toBe(1);
    expect(byId.y.col).toBe(1);
    expect(byId.z).toMatchObject({ col: 2, rowStart: 0, rowEnd: 3 });
    expect(g.blanks).toEqual([]);
  });

  it("moves rows together so a step never spans an ingredient it doesn't use", () => {
    const g = layoutGrid({
      ingredientIds: ["flour", "butter", "eggs", "sugar", "sprinkles"],
      steps: [
        { id: "cream", number: 1, text: "Cream", ingredientIds: ["butter", "sugar"], stepIds: [] },
        { id: "beat", number: 2, text: "Beat in", ingredientIds: ["eggs"], stepIds: ["cream"] },
        { id: "fold", number: 3, text: "Fold in", ingredientIds: ["flour"], stepIds: ["beat"] },
      ],
    });
    expect(g.ingredientIds).toEqual(["flour", "butter", "sugar", "eggs", "sprinkles"]);
    const byId = Object.fromEntries(g.cells.map((c) => [c.stepId, c]));
    expect(byId.cream).toMatchObject({ rowStart: 1, rowEnd: 2 });
    expect(byId.beat).toMatchObject({ rowStart: 1, rowEnd: 3 });
    expect(byId.fold).toMatchObject({ rowStart: 0, rowEnd: 3 });
  });
});
