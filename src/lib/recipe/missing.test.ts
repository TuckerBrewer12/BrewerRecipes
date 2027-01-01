import { describe, expect, it } from "vitest";

import { emptyDraft, type RecipeDraft } from "../models";
import { applyAnswers, findMissing, hasMissing } from "./missing";

const draft: RecipeDraft = {
  ...emptyDraft(),
  title: "Brownies",
  cookTime: "30 min",
  ingredients: [
    { key: "flour", quantity: "", unit: "", name: "flour", note: "", originalText: "flour", uncertain: "smudged" },
    { key: "salt", quantity: "", unit: "", name: "salt", note: "to taste" },
    { key: "eggs", quantity: "2", unit: "", name: "eggs", note: "" },
  ],
  steps: [
    { key: "mix", text: "Mix.", uses: ["flour", "eggs"] },
    { key: "bake", text: "Bake until done.", uses: ["mix"] },
  ],
};

const hints = {
  ingredientsNeedingAmount: ["flour", "eggs"],
  stepQuestions: [{ key: "bake", question: "What oven temperature?" }],
};

describe("findMissing", () => {
  it("lists blank details, needed amounts and step questions", () => {
    expect(findMissing(draft, hints)).toEqual({
      details: ["ownerName", "makes", "prepTime"],
      ingredients: ["flour"],
      steps: hints.stepQuestions,
    });
  });

  it("finds nothing in a complete recipe", () => {
    const full = { ...draft, ownerName: "Ruth", makes: "12", prepTime: "10 min" };
    expect(hasMissing(findMissing(full, { ingredientsNeedingAmount: [], stepQuestions: [] }))).toBe(false);
  });
});

describe("applyAnswers", () => {
  it("fills what was answered and keeps keys, uses and original text", () => {
    const next = applyAnswers(draft, {
      details: { ownerName: " Ruth ", makes: "" },
      ingredients: { flour: { quantity: "1/2", unit: "cup" } },
      steps: { bake: "Bake at 350°F until done." },
    });
    expect(next.ownerName).toBe("Ruth");
    expect(next.makes).toBe("");
    expect(next.ingredients[0]).toMatchObject({ key: "flour", quantity: "1/2", unit: "cup", originalText: "flour", uncertain: "smudged" });
    expect(next.steps[1]).toMatchObject({ key: "bake", text: "Bake at 350°F until done.", uses: ["mix"] });
  });

  it("changes nothing when everything is skipped", () => {
    const next = applyAnswers(draft, { details: {}, ingredients: { flour: { quantity: "", unit: "" } }, steps: { bake: "" } });
    expect(next).toEqual(draft);
  });
});
