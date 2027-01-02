import { expect, it } from "vitest";

import { findNames, knownName } from "./names";

const people = ["Aunt Ruth", "Mamaw", "Robin Brewer", "Tucker Brewer"];

it("keeps the spelling that is already in the list", () => {
  for (const typed of ["mamaw", " MAMAW ", "Mamaw."]) expect(knownName(people, typed)).toBe("Mamaw");
  expect(knownName(people, "aunt  ruth")).toBe("Aunt Ruth");
});

it("keeps a new name as it was typed", () => {
  expect(knownName(people, "  Uncle   Joe ")).toBe("Uncle Joe");
  expect([knownName(people, ""), knownName(["?"], "!")]).toEqual(["", "!"]);
});

it("finds names by the start of any word", () => {
  expect(findNames(people, "brew")).toEqual(["Robin Brewer", "Tucker Brewer"]);
  expect(findNames(people, "ru")).toEqual(["Aunt Ruth"]);
  expect(findNames(people, "tucker b")).toEqual(["Tucker Brewer"]);
  expect(findNames(people, " ")).toEqual(people);
});

it("also finds a name that is a letter off", () => {
  expect(findNames(people, "Mammaw")).toEqual(["Mamaw"]);
  expect(findNames(people, "Robyn")).toEqual(["Robin Brewer"]);
  expect(findNames(people, "Uncle Joe")).toEqual([]);
});
