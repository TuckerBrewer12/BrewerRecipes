import { describe, expect, it } from "vitest";

import { gridGaps, layoutGrid, type GridLayout } from "./grid";

const step = (id: string, ingredientIds: string[] = [], stepIds: string[] = []) => ({ id, text: id, ingredientIds, stepIds });
const places = (g: GridLayout) => Object.fromEntries(g.steps.map((s) => [s.id, [s.col, s.rowStart, s.rowEnd]]));
const names = (g: GridLayout) => g.rows.map((r) => (r.kind === "step" ? `from ${r.number}` : r.id));

describe("layoutGrid", () => {
  it("lays out the brownies like the design", () => {
    const all = ["butter", "sugar", "vanilla", "espresso", "eggs", "flour", "cocoa", "soda", "salt"];
    const g = layoutGrid(all, [
      step("grease"),
      step("preheat"),
      step("melt", ["butter"]),
      step("mix", ["sugar", "vanilla", "espresso"], ["melt"]),
      step("eggs", ["eggs"], ["mix"]),
      step("fold", ["flour", "cocoa", "soda", "salt"], ["eggs"]),
      step("bake", [], ["fold"]),
    ])!;
    expect(g.setup.map((s) => s.number)).toEqual([1, 2]);
    expect(names(g)).toEqual(all);
    expect(places(g)).toEqual({ melt: [1, 0, 0], mix: [2, 0, 3], eggs: [3, 0, 4], fold: [4, 0, 8], bake: [5, 0, 8] });
    expect(gridGaps(g)).toEqual([
      { col: 1, rowStart: 1, rowEnd: 8 },
      { col: 2, rowStart: 4, rowEnd: 8 },
      { col: 3, rowStart: 5, rowEnd: 8 },
    ]);
  });

  it("is null when no step says what it uses", () => {
    expect(layoutGrid(["flour"], [step("mix"), step("bake", [], ["mix"])])).toBeNull();
  });

  it("moves rows so a step never covers something it doesn't use", () => {
    const g = layoutGrid(["flour", "milk", "salt", "eggs"], [step("dry", ["flour", "salt"]), step("wet", ["milk", "eggs"]), step("join", [], ["dry", "wet"])])!;
    expect(names(g)).toEqual(["flour", "salt", "milk", "eggs"]);
    expect(places(g)).toEqual({ dry: [1, 0, 1], wet: [1, 2, 3], join: [2, 0, 3] });
    expect(gridGaps(g)).toEqual([]);
  });

  it("puts a step that names nothing after the one before it, and builds on both", () => {
    const g = layoutGrid(["flour", "lemon"], [step("crust", ["flour"]), step("bake"), step("cool"), step("top", ["lemon"], ["crust"])])!;
    expect(places(g)).toEqual({ crust: [1, 0, 0], bake: [2, 0, 0], cool: [3, 0, 0], top: [4, 0, 1] });
    expect(g.steps[3].inputs[0]).toEqual({ kind: "step", number: 3 });
  });

  it("gives an ingredient or a step used twice a second row", () => {
    const g = layoutGrid(["sugar", "egg"], [step("syrup", ["sugar"]), step("cake", ["egg", "sugar"], ["syrup"]), step("glaze", [], ["syrup"])])!;
    expect(names(g)).toEqual(["sugar", "sugar", "egg", "from 1"]);
    expect(g.rows[1]).toEqual({ kind: "ingredient", id: "sugar", alsoIn: 1 });
    expect(places(g)).toEqual({ syrup: [1, 0, 0], cake: [2, 0, 2], glaze: [2, 3, 3] });
  });

  it("keeps an ingredient no step uses, in the last row", () => {
    const g = layoutGrid(["rock salt", "cream"], [step("freeze", ["cream"])])!;
    expect(names(g)).toEqual(["cream", "rock salt"]);
    expect(g.unused).toEqual(["rock salt"]);
    expect(gridGaps(g)).toEqual([{ col: 1, rowStart: 1, rowEnd: 1 }]);
  });
});
