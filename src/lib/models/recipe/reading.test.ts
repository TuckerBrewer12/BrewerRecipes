import { expect, it } from "vitest";

import { emptyDraft, recipeDraftSchema, type RecipeDraft } from "./draft";
import { pickReading, undoPick, usableReadings } from "./reading";

const line = (name: string) => ({ quantity: "2", unit: "cans", name, brand: "", note: "rinse" });
const each = { label: "2 cans of each?", lines: [line("black beans"), line("chili beans")] };
const draft = (): RecipeDraft => ({
  ...emptyDraft(),
  title: "Chili",
  ingredients: [
    { key: "beef", quantity: "4", unit: "lb", name: "hamburger meat", note: "" },
    { key: "beans", section: "Beans", ...line("black beans and chili beans"), originalText: "2 cans black beans and chili beans, rinse", uncertain: "2 of each, or 2 in all", readings: [each] },
    { key: "salt", section: null, quantity: "", unit: "", name: "salt", note: "" },
  ],
  steps: [{ key: "mix", text: "Mix.", uses: ["beef", "beans", "salt"] }],
});

it("puts a line for each in place of the one in doubt, and in its step", () => {
  const { draft: next, picked } = pickReading(draft(), "beans", each)!;
  expect(next.ingredients.map((i) => i.name)).toEqual(["hamburger meat", "black beans", "chili beans", "salt"]);
  expect(next.ingredients.slice(1, 3)).toMatchObject([
    { key: "beans", quantity: "2", note: "rinse", section: "Beans", originalText: "2 cans black beans and chili beans, rinse" },
    { quantity: "2", note: "rinse", section: null, originalText: "2 cans black beans and chili beans, rinse" },
  ]);
  expect(next.ingredients.some((i) => i.uncertain || i.readings)).toBe(false);
  expect(next.steps[0].uses).toEqual(["beef", ...picked.keys, "salt"]);
});

it("can be undone, also after other changes", () => {
  const { draft: next, picked } = pickReading(draft(), "beans", each)!;
  expect(undoPick(next, picked)).toEqual(draft());
  const title = { ...next, title: "Dad's chili" };
  expect(undoPick(title, picked)).toEqual({ ...draft(), title: "Dad's chili" });
});

it("does nothing when the line is gone", () => expect(pickReading(draft(), "gone", each)).toBeUndefined());

it("only offers readings that change something", () => {
  const now = draft().ingredients[1];
  const empty = { label: "x", lines: [] };
  const same = { label: "As it is?", lines: [line("Black beans and chili beans")] };
  const nameless = { label: "x", lines: [line(" ")] };
  expect(usableReadings([empty, same, nameless, { ...each, label: " " }, each], now)).toEqual([each]);
});

it("offers a teaspoon for a tablespoon", () => {
  const powder = (unit: string) => ({ quantity: "1", unit, name: "baking powder", note: "" });
  const teaspoon = { label: "1 teaspoon?", lines: [powder("t")] };
  expect(usableReadings([teaspoon], { key: "p", ...powder("T") })).toEqual([teaspoon]);
});

it("isn't saved with the recipe", () => expect(JSON.stringify(recipeDraftSchema.parse(draft()))).not.toContain("readings"));
