import { describe, expect, it } from "vitest";

import { emptyDraft, type RecipeDraft } from "../models";
import { ADDED, applyChanges, forSecondLook, NOT_FOUND, type Changes } from "./second-look";

const first = (): RecipeDraft => ({
  ...emptyDraft(),
  title: "Chili",
  cookTime: "1 hour",
  ingredients: [
    { key: "beans", quantity: "2", unit: "cans", name: "beans", note: "rinse", uncertain: "smudged" },
    { key: "beef", quantity: "4", unit: "lb", name: "hamburger meat", note: "" },
  ],
  steps: [
    { key: "cook", text: "Cook hamburger meat.", uses: ["beef"] },
    { key: "mix", text: "Mix in beans.", uses: ["beans", "cook"] },
  ],
});
const none: Changes = { details: [], ingredients: [], steps: [] };
const row = { section: null, quantity: "", unit: "", name: "", brand: "", note: "", step: -1 };
const apply = (changes: Partial<Changes>) => applyChanges(first(), { ...none, ...changes });

describe("applyChanges", () => {
  it("marks nothing when there is nothing to change, and keeps the first reader's own doubt", () => {
    expect(apply({})).toEqual({ draft: first(), warnings: [] });
  });

  it("marks only the line that changed, with what it was", () => {
    const { draft, warnings } = apply({ ingredients: [{ ...row, at: 1, change: "replace", quantity: "5", unit: "lb", name: "hamburger meat" }] });
    expect(draft.ingredients[1]).toMatchObject({ key: "beef", quantity: "5", uncertain: "changed by a second look", readings: [{ label: "Use “4 lb hamburger meat”", lines: [{ quantity: "4", name: "hamburger meat" }] }] });
    expect(draft.ingredients[0]).toEqual(first().ingredients[0]);
    expect([draft.steps, warnings]).toEqual([first().steps, []]);
  });

  it("ignores a change that says the same thing", () => {
    const { draft, warnings } = apply({
      details: [{ field: "title", value: "chili" }],
      ingredients: [{ ...row, at: 1, change: "replace", quantity: "4", unit: "lb.", name: "Hamburger meat" }],
      steps: [{ at: 0, change: "replace", text: "Cook hamburger meat" }],
    });
    expect({ draft, warnings }).toEqual({ draft: first(), warnings: [] });
  });

  it.each([["T", "t"], ["t", "T"], ["T.", "t."], ["", "#"]])("marks a unit changed from “%s” to “%s”", (from, to) => {
    const d = first();
    d.ingredients[1].unit = from;
    const { draft } = applyChanges(d, { ...none, ingredients: [{ ...row, at: 1, change: "replace", quantity: "4", unit: to, name: "hamburger meat" }] });
    expect(draft.ingredients[1]).toMatchObject({ unit: to, uncertain: expect.stringContaining("") });
  });

  it("marks a tablespoon changed to a teaspoon in a step, and not a capital", () => {
    const d = first();
    d.steps[0].text = "DON'T ADD 1 T salt";
    const step = (text: string) => applyChanges(d, { ...none, steps: [{ at: 0, change: "replace", text }] }).draft.steps[0].uncertain;
    expect(step("Don't add 1 t salt")).toBeTruthy();
    expect(step("Don't add 1 T salt")).toBeUndefined();
  });

  it("keeps a line that should go, and marks it", () => {
    const { draft } = apply({ ingredients: [{ ...row, at: 0, change: "remove" }], steps: [{ at: 1, change: "remove", text: "" }] });
    expect(draft.ingredients[0]).toMatchObject({ name: "beans", uncertain: NOT_FOUND });
    expect(draft.steps[1]).toMatchObject({ text: "Mix in beans.", uncertain: NOT_FOUND });
  });

  it("adds a line in its place and puts it in its step", () => {
    const { draft } = apply({
      ingredients: [
        { ...row, at: 0, change: "add", quantity: "3-4", unit: "cans", name: "tomato sauce", step: 1 },
        { ...row, at: -1, change: "add", name: "salt" },
      ],
    });
    expect(draft.ingredients.map((i) => i.name)).toEqual(["salt", "beans", "tomato sauce", "hamburger meat"]);
    expect(draft.ingredients[2]).toMatchObject({ uncertain: ADDED, originalText: "3-4 cans tomato sauce" });
    expect(draft.steps[1].uses).toEqual(["beans", "cook", draft.ingredients[2].key]);
  });

  it("joins a new step to the ones around it", () => {
    const { draft } = apply({ steps: [{ at: 0, change: "add", text: "Drain grease." }, { at: 1, change: "add", text: "Simmer." }] });
    const [cook, drain, mix, simmer] = draft.steps;
    expect([drain.uses, mix.uses, simmer.uses]).toEqual([[cook.key], ["beans", drain.key], [mix.key]]);
  });

  it("warns about a changed detail, which has no line of its own", () => {
    const { draft, warnings } = apply({
      details: [{ field: "cookTime", value: "2 hours" }, { field: "makes", value: "Serves 8" }, { field: "title", value: "" }],
    });
    expect(draft).toMatchObject({ cookTime: "2 hours", makes: "Serves 8" });
    expect(warnings).toEqual([
      "The cook time was first read as “1 hour”",
      "Only a second look found the yield “Serves 8”",
      "A second look didn’t find the title “Chili” on the card",
    ]);
  });

  it("ignores lines that don't exist and empty ones", () => {
    const { draft } = apply({
      ingredients: [{ ...row, at: 9, change: "remove" }, { ...row, at: 0, change: "replace" }, { ...row, at: 0, change: "add" }],
      steps: [{ at: 0, change: "replace", text: " " }, { at: 5, change: "replace", text: "x" }],
    });
    expect(draft).toEqual(first());
  });
});

it("numbers every line for the second look, and leaves out the first reader's doubts", () => {
  const sent = forSecondLook(first());
  expect(sent.ingredients.map((i) => i.at)).toEqual([0, 1]);
  expect(JSON.stringify(sent)).not.toContain("smudged");
});
