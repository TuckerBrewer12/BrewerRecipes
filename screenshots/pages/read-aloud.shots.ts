import type { Page } from "@playwright/test";

import type { VoiceAnswer } from "../../src/lib/voice";
import { expect, test } from "../test";

// A made-up recipe. The microphone is silent, and the answers below stand in for the AI.
const SAID = "Buttermilk biscuits. Some flour and three quarters of a cup of cold buttermilk. Stir it with a fork, then bake until golden.";

const ANSWER: VoiceAnswer = {
  draft: {
    title: "Buttermilk Biscuits",
    ownerName: "",
    category: "Bread",
    tags: [],
    makes: "",
    prepTime: "",
    cookTime: "",
    source: "",
    notes: "",
    ingredients: [
      { key: "flour", quantity: "", unit: "", name: "flour", note: "" },
      { key: "milk", quantity: "3/4", unit: "cup", name: "buttermilk", note: "cold" },
    ],
    steps: [
      { key: "mix", text: "Stir it with a fork.", uses: ["flour", "milk"] },
      { key: "bake", text: "Bake until golden.", uses: ["mix"] },
    ],
    originalImagePaths: [],
  },
  missing: { details: ["ownerName"], ingredients: ["flour"], steps: [] },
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
