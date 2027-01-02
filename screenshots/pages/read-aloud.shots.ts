import type { Page } from "@playwright/test";

import type { VoiceAnswer } from "../../src/lib/voice";
import { expect, test } from "../test";

// The family's ice cream card, read aloud. The microphone is silent, and the answers below stand in for the AI.
const SAID =
  "Ice cream. Rock salt, 4 cups sugar, 2 cans Eagle Brand sweetened condensed milk, 1 gallon milk, 12 eggs, a pinch of salt and 2 teaspoons vanilla. " +
  "Whip everything without the milk. Put half the milk, mix, put half the milk, mix.";

const ANSWER: VoiceAnswer = {
  draft: {
    title: "Ice Cream",
    ownerName: "",
    category: "Dessert",
    tags: [],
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

/** A microphone that hums, or that the browser blocks. */
async function microphone(page: Page, allowed: boolean) {
  await page.addInitScript((allowed) => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (!allowed) throw new DOMException("blocked", "NotAllowedError");
      const audio = new AudioContext();
      const out = audio.createMediaStreamDestination();
      const hum = audio.createOscillator();
      hum.connect(out);
      hum.start();
      return out.stream;
    };
  }, allowed);
}

async function record(page: Page, { said = SAID, wait = false }: { said?: string; wait?: boolean } = {}) {
  await microphone(page, true);
  await page.route("**/api/voice/piece", (route) => route.fulfill({ json: { text: said } }));
  await page.route("**/api/voice", (route) => (wait ? undefined : route.fulfill({ json: ANSWER })));
  await page.goto("/recipes/new/aloud");
  await expect(page.getByRole("timer")).toHaveText("0:01");
  await page.getByRole("button", { name: "Stop and write it down" }).click();
}

test("listening", async ({ page, picture }) => {
  await microphone(page, true);
  // Stops the clock and the bars, which only move on a timer.
  await page.addInitScript(() => (window.setInterval = (() => 0) as unknown as typeof window.setInterval));
  await page.goto("/recipes/new/aloud");
  await expect(page.getByRole("heading", { name: "Listening" })).toBeVisible();
  await picture("aloud-listening");
});

test("writing it down", async ({ page, picture }) => {
  await record(page, { wait: true });
  await expect(page.getByRole("heading", { name: "Writing it down" })).toBeVisible();
  await picture("aloud-writing");
});

test("nothing heard", async ({ page, picture }) => {
  await record(page, { said: "" });
  await expect(page.getByText("We didn’t hear anything")).toBeVisible();
  await picture("aloud-nothing-heard");
});

test("microphone is off", async ({ page, picture }) => {
  await microphone(page, false);
  await page.goto("/recipes/new/aloud");
  await expect(page.getByRole("heading", { name: "Turn on the microphone" })).toBeVisible();
  await picture("aloud-microphone-off");
});

test("missing from what was said", async ({ page, picture }) => {
  await record(page);
  await expect(page.getByRole("heading", { name: "A few things you didn’t say" })).toBeVisible();
  await picture("aloud-missing");
});

test("review what was said", async ({ page, picture }) => {
  await record(page);
  await page.getByRole("button", { name: "Skip all" }).click();
  await expect(page.getByRole("heading", { name: "Review recipe" })).toBeVisible();
  await picture("aloud-review");
});
