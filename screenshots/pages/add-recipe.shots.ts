import type { Page } from "@playwright/test";

import type { ScanAnswer } from "../../src/lib/scan";
import { dropPhotos, expect, test } from "../test";

// A real family card, front and back. Photos stay in the browser, and the answer below stands in for the AI.
const CARDS = ["screenshots/cards/pie-filling-front.jpg", "screenshots/cards/pie-filling-back.jpg"];

const ANSWER: ScanAnswer = {
  draft: {
    title: "Mamaw's Basic Pie Filling",
    ownerName: "",
    category: "Dessert",
    tags: ["Pie", "Coconut", "Banana"],
    makes: "",
    prepTime: "",
    cookTime: "15 to 20 min",
    source: "",
    notes: "Use a glass or stainless steel bowl only, never plastic.",
    ingredients: [
      { key: "milk", quantity: "1", unit: "12 oz can", name: "milk", brand: "Pet", note: "" },
      { key: "water", quantity: "1", unit: "12 oz can", name: "water", note: "" },
      { key: "flour", quantity: "3", unit: "tbsp", name: "all purpose flour", note: "or corn starch" },
      { key: "sugar", quantity: "1", unit: "cup", name: "sugar", note: "" },
      { key: "yolks", quantity: "4", unit: "", name: "egg yolks", note: "" },
      { key: "vanilla", quantity: "1", unit: "tsp", name: "vanilla flavoring", note: "", uncertain: "changed by a second look", readings: [{ label: "Use “2 tsp vanilla flavoring”", lines: [{ quantity: "2", unit: "tsp", name: "vanilla flavoring", note: "" }] }] },
      { key: "butter", quantity: "2", unit: "tbsp", name: "butter", note: "" },
      { key: "bananas", quantity: "", unit: "", name: "bananas", note: "for banana pudding" },
      { key: "whites", quantity: "3 to 4", unit: "", name: "egg whites", note: "" },
      { key: "meringue-sugar", quantity: "1/3", unit: "cup", name: "sugar", note: "for the meringue" },
      { key: "tartar", quantity: "1/4", unit: "tsp", name: "cream of tartar", note: "optional" },
    ],
    steps: [
      { key: "cook", text: "Cook filling over low to med. heat and carefully stir. It will bubble up thick.", uses: ["milk", "water", "flour", "sugar", "yolks", "vanilla", "butter"] },
      { key: "add", text: "Coconut or bananas are added after thick.", uses: ["cook", "bananas"] },
      { key: "beat", text: "Mixer on high til frothy, then gradually add 1/3 cup sugar. Beat til stiff peaks.", uses: ["whites", "tartar", "meringue-sugar"] },
      { key: "bake", text: "Cover meringue to edge of custard filling in the baked 9\" pie crust. Bake 15 to 20 min. in a 350° oven til browned.", uses: ["add", "beat"] },
    ],
    originalImagePaths: [],
  },
  warnings: ["The cook time was first read as “15 to 25 min”"],
  missing: {
    details: ["ownerName", "makes", "prepTime"],
    ingredients: ["bananas"],
    steps: [{ key: "cook", question: "About how long does the filling cook?" }],
  },
  photoUrls: [],
};

async function addCards(page: Page) {
  await page.goto("/recipes/new/scan");
  await page.getByTestId("library").setInputFiles(CARDS);
  await expect(page.getByAltText("Photo 2")).toBeVisible();
}

async function read(page: Page, answer: ScanAnswer) {
  await page.route("**/api/scan/photo", (route) => route.fulfill({ json: { path: "card.jpg" } }));
  await page.route("**/api/scan", (route) => route.fulfill({ json: answer }));
  await addCards(page);
  await page.getByRole("button", { name: "Done" }).click();
}

test("type a recipe in", async ({ page, picture }) => {
  await page.goto("/recipes/new");
  await picture("add-recipe");
});

test("choose whose recipe it is", async ({ page, picture }) => {
  await page.goto("/recipes/new");
  const person = page.getByLabel("Whose recipe");
  await page.getByRole("button", { name: "Show names" }).click();
  await picture("person-list", { whole: false });
  await page.getByRole("option", { name: "Grandma Example" }).click();
  await expect(person).toHaveValue("Grandma Example");
  await person.fill("nanna");
  await expect(page.getByRole("listbox", { name: "Names" }).getByRole("option")).toHaveText(["Nana Example", "Add “nanna”"]);
  await picture("person-typed", { whole: false });
  await person.fill("nana example");
  await page.getByLabel("Title").click();
  await expect(person).toHaveValue("Nana Example");
  await person.fill("Mamaw");
  await page.getByRole("option", { name: "Add “Mamaw”" }).click();
  await expect(person).toHaveValue("Mamaw");
  await expect(page.getByText("New person")).toBeVisible();
});

test("scan before a photo", async ({ page, picture }) => {
  await page.goto("/recipes/new/scan");
  await picture("scan-start");
});

test("scan", async ({ page, picture }) => {
  await addCards(page);
  await picture("scan", { photos: true });
});

test("photos dropped on the page", async ({ page, picture }) => {
  await page.goto("/recipes/new/scan");
  await dropPhotos(page, CARDS, { hold: true });
  await expect(page.getByText("Drop photos here").first()).toBeVisible();
  await picture("scan-drop");
  await dropPhotos(page, CARDS);
  await expect(page.getByAltText("Photo 2")).toBeVisible();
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

test("use another reading, and undo it", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByRole("button", { name: "Use “2 tsp vanilla flavoring”" }).click();
  await expect(page.getByLabel("Amount, ingredient 6")).toHaveValue("2");
  await picture("scan-picked", { photos: true });
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Amount, ingredient 6")).toHaveValue("1");
  await expect(page.getByRole("button", { name: "Use “2 tsp vanilla flavoring”" })).toBeVisible();
});

test("compare with the card", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByRole("button", { name: "Compare 1 line with the card" }).click();
  await expect(page.getByRole("heading", { name: "Compare with the card" })).toBeVisible();
  await picture("scan-compare", { photos: true });
});

test("photo dropped during review", async ({ page }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await dropPhotos(page, [CARDS[1]]);
  await expect(page.getByText("Photo added")).toBeVisible();
});

test("photo added during review", async ({ page, picture }) => {
  await read(page, ANSWER);
  await page.getByRole("button", { name: "Skip all" }).click();
  await page.getByTestId("add-photo").setInputFiles(CARDS[1]);
  await expect(page.getByText("Photo added")).toBeVisible();
  await picture("scan-photo-added", { photos: true });
});
