import { expect, it } from "vitest";

import { headingsOnce, moveStep, removeRow } from "./draft";

const steps = [
  { key: "a", text: "Mix", uses: ["flour"] },
  { key: "b", text: "Bake", uses: ["a", "butter"] },
  { key: "c", text: "Cool", uses: ["b"] },
];

it("removes a link that would point forward, and says so", () => {
  const next = moveStep(steps, 1, 0);
  expect(next.map((s) => [s.key, s.uses])).toEqual([["b", ["butter"]], ["a", ["flour"]], ["c", ["b"]]]);
  expect(next[0].uncertain).toMatch(/link was removed/);
  expect(next[1].uncertain).toBeUndefined();
});

it("also catches moving the used step down", () => {
  expect(moveStep(steps, 0, 1)[0]).toMatchObject({ key: "b", uses: ["butter"] });
});

it("leaves everything alone at the ends of the list", () => {
  expect(moveStep(steps, 0, -1)).toEqual(steps);
});

const rows = ["Crust", "Crust", "Filling", "Filling", null].map((section, i) => ({ key: String(i), section }));

it("shows a heading once per group", () => {
  expect(headingsOnce(rows).map((r) => r.section)).toEqual(["Crust", null, "Filling", null, null]);
});

it("keeps the heading when the first row of a group is removed", () => {
  expect(removeRow(headingsOnce(rows), "0").map((r) => r.section)).toEqual(["Crust", "Filling", null, null]);
  expect(removeRow(headingsOnce(rows), "1").map((r) => r.section)).toEqual(["Crust", "Filling", null, null]);
});
