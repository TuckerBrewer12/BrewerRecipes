import { describe, expect, it } from "vitest";

import { emptyDraft } from "../models";
import { buildSearchText, searchGroups } from "./search";

describe("searchGroups", () => {
  it("adds kitchen synonyms, including phrases and plurals", () => {
    expect(searchGroups("scallions soup")).toEqual([["scallions", "scallion", "green onion", "spring onion"], ["soup"]]);
    expect(searchGroups("ground beef")[0]).toContain("hamburger");
  });
  it("knows a cookie from its plural", () => {
    for (const w of ["cookie", "cookies", "biscuits"]) expect(searchGroups(w)[0]).toEqual(expect.arrayContaining(["cookie", "biscuit"]));
  });
  it("treats hyphens and apostrophes as breaks between words", () => {
    expect(searchGroups("pot-roast")).toEqual(searchGroups("pot roast"));
    expect(searchGroups("O’Brien potatoes")).toEqual([["o"], ["brien"], ["potatoes"]]);
    expect(searchGroups("all-purpose flour")[0]).toContain("plain flour");
  });
  it("drops filler words and possessives", () => {
    expect(searchGroups("that recipe with Grandma’s ham")).toEqual([expect.arrayContaining(["grandma"]), ["ham"]]);
  });
  it("copes with nothing useful", () => {
    expect(searchGroups("  ")).toEqual([]);
    expect(searchGroups("the recipe")).toEqual([]);
  });
});

it("makes brands, notes and steps searchable", () => {
  const d = emptyDraft("Ruth");
  d.notes = "Only sold at Harps";
  d.ingredients = [{ key: "a", quantity: "2", unit: "cups", name: "flour", brand: "White Lily", note: "" }];
  d.steps = [{ key: "s", text: "Knead gently.", uses: [] }];
  const t = buildSearchText(d);
  for (const w of ["Ruth", "Harps", "White Lily", "Knead"]) expect(t).toContain(w);
});
