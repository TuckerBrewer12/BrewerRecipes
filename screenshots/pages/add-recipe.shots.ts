import type { Page } from "@playwright/test";

import type { ScanAnswer } from "../../src/lib/scan";
import { expect, test } from "../test";

// Made-up cards. Photos stay in the browser, and the answers below stand in for the AI.
const CARDS = ["screenshots/cards/biscuits.jpg", "screenshots/cards/chili.jpg"];

const ANSWER: ScanAnswer = {
  draft: {
    title: "Buttermilk Biscuits",
    ownerName: "",
    category: "Bread",
    tags: [],
    makes: "",
    prepTime: "15 min",
    cookTime: "",
    source: "",
    notes: "Do not twist the cutter!",
    ingredients: [
      { key: "flour", quantity: "", unit: "", name: "flour", brand: "White Lily", note: "", uncertain: "a second reading saw “2 cups White Lily flour”" },
      { key: "milk", quantity: "3/4", unit: "cup", name: "buttermilk", note: "cold" },
    ],
    steps: [
      { key: "mix", text: "Stir in buttermilk with a fork.", uses: ["flour", "milk"] },
      { key: "bake", text: "Bake until golden.", uses: ["mix"] },
    ],
    originalImagePaths: [],
  },
  warnings: ["A second reading didn’t see the prep time “15 min”"],
  missing: {
    details: ["ownerName", "makes", "cookTime"],
    ingredients: ["flour"],
    steps: [{ key: "bake", question: "What oven temperature, and for how long?" }],
  },
  photoUrls: [],
};

async function addCards(page: Page) {
  await page.goto("/recipes/new/scan");
  await page.getByTestId("library").setInputFiles(CARDS);
  await expect(page.getByAltText("Photo 2")).toBeVisible();
}

async function read(page: Page, answer: ScanAnswer) {
  await page.route("**/api/scan/photo", (route) => route.fulfill({ json: { path: "made-up.jpg" } }));
  await page.route("**/api/scan", (route) => route.fulfill({ json: answer }));
  await addCards(page);
  await page.getByRole("button", { name: "Done" }).click();
}

test("type a recipe in", async ({ page, picture }) => {
  await page.goto("/recipes/new");
  await picture("add-recipe");
});

test("scan before a photo", async ({ page, picture }) => {
  await page.goto("/recipes/new/scan");
  await picture("scan-start");
});

test("scan", async ({ page, picture }) => {
  await addCards(page);
  await picture("scan", { photos: true });
});

test("scan that can't be read", async ({ page, picture }) => {
  await read(page, { reason: "unreadable" });
  await expect(page.getByText("We couldn’t read this recipe")).toBeVisible();
  await picture("scan-unreadable", { photos: true });
});

test("missing information", async ({ page, picture }) => {
  await read(page, ANSWER);
  await expect(page.getByRole("heading", { name: "A few things the card didn’t say" })).toBeVisible();
  await picture("scan-missing");
});

test("review", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await expect(page.getByRole("heading", { name: "Review recipe" })).toBeVisible();
  await picture("scan-review", { photos: true });
});

test("what a step uses", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByRole("button", { name: "Add what step 2 uses" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await picture("scan-uses", { whole: false, photos: true });
});

test("compare with the card", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByRole("button", { name: "Compare 1 line with the card" }).click();
  await expect(page.getByRole("heading", { name: "Compare with the card" })).toBeVisible();
  await picture("scan-compare", { photos: true });
});

test("photo added during review", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByTestId("add-photo").setInputFiles(CARDS[1]);
  await expect(page.getByText("Photo added")).toBeVisible();
  await picture("scan-photo-added", { photos: true });
});
