import type { Page } from "@playwright/test";

import type { VoiceAnswer } from "../../src/lib/voice-answer";
import { expect, test } from "../test";

// The family's ice cream card, as a phone's dictation would type it. The answer below stands in for the AI.
const SAID =
  "Ice cream. Rock salt, 4 cups sugar, 2 cans Eagle Brand sweetened condensed milk, 1 gallon milk, 12 eggs, a pinch of salt and 2 teaspoons vanilla. " +
  "Whip everything without the milk. Put half the milk, mix, put half the milk, mix.";

const ANSWER: VoiceAnswer = {
  draft: {
    title: "Ice Cream",
    ownerName: "",
    category: "Dessert",
    tags: ["Ice cream"],
    makes: "",
    prepTime: "",
    cookTime: "",
    source: "",
    notes: "",
    ingredients: [
      { key: "rock-salt", quantity: "", unit: "", name: "rock salt", note: "" },
      { key: "sugar", quantity: "4", unit: "cups", name: "sugar", note: "" },
      { key: "condensed", quantity: "2", unit: "cans", name: "sweetened condensed milk", brand: "Eagle Brand", note: "" },
      { key: "milk", quantity: "1", unit: "gallon", name: "milk", note: "" },
      { key: "eggs", quantity: "12", unit: "", name: "eggs", note: "" },
      { key: "salt", quantity: "1", unit: "pinch", name: "salt", note: "" },
      { key: "vanilla", quantity: "2", unit: "tsp", name: "vanilla", note: "" },
    ],
    steps: [
      { key: "whip", text: "Whip everything without the milk.", uses: ["sugar", "condensed", "eggs", "salt", "vanilla"] },
      { key: "milk-in", text: "Put half the milk, mix, put half the milk, mix.", uses: ["whip", "milk"] },
    ],
    originalImagePaths: [],
  },
  missing: { details: ["ownerName"], ingredients: ["rock-salt"], steps: [] },
};

async function say(page: Page, answer?: VoiceAnswer) {
  await page.route("**/api/voice", (route) => (answer ? route.fulfill({ json: answer }) : undefined));
  await page.goto("/recipes/new/aloud");
  await page.getByLabel("Your recipe").fill(SAID);
  await page.getByRole("button", { name: "Make the recipe" }).click();
}

test("read aloud", async ({ page, picture }) => {
  await page.goto("/recipes/new/aloud");
  await expect(page.getByLabel("Your recipe")).toBeVisible();
  await picture("aloud");
});

test("making the recipe", async ({ page, picture }) => {
  await say(page);
  await expect(page.getByRole("heading", { name: "Making the recipe" })).toBeVisible();
  await picture("aloud-writing");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByLabel("Your recipe")).toHaveValue(SAID);
});

test("not a recipe", async ({ page, picture }) => {
  await say(page, { reason: "not-a-recipe" });
  await expect(page.getByText("That didn’t sound like a recipe")).toBeVisible();
  await expect(page.getByLabel("Your recipe")).toHaveValue(SAID);
  await picture("aloud-failed");
});

test("missing from what was said", async ({ page, picture }) => {
  await say(page, ANSWER);
  await expect(page.getByRole("heading", { name: "A few things you didn’t say" })).toBeVisible();
  await picture("aloud-missing");
});

test("review what was said", async ({ page, picture }) => {
  await say(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await expect(page.getByRole("heading", { name: "Review recipe" })).toBeVisible();
  await picture("aloud-review");
});
