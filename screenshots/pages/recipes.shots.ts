import { expect, test } from "../test";

// From database/made-up-family.sql.
const LEMON_BARS = "/recipes/00000000-0000-4000-8000-000000000201";

test("recipe list", async ({ page, picture }) => {
  await page.goto("/recipes");
  await picture("recipes");
});

test("recipe filters", async ({ page, picture }) => {
  await page.goto("/recipes");
  await page.getByRole("button", { name: "Filters" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await picture("recipe-filters", { whole: false });
  await page.getByLabel("Whose recipe").selectOption("Nana Example (1)");
  await page.getByRole("button", { name: "Show recipes" }).click();
  await expect(page.getByText("1 recipe", { exact: true })).toBeVisible();
});

test("recipe search with no match", async ({ page, picture }) => {
  await page.goto("/recipes?q=rhubarb&category=Dessert");
  await picture("recipes-no-match");
});

test("recipe", async ({ page, picture }) => {
  await page.goto(LEMON_BARS);
  await picture("recipe");
});

test("recipe, doubled and in metric", async ({ page }) => {
  await page.goto(LEMON_BARS);
  await page.getByRole("tab", { name: "Double" }).click();
  await page.getByRole("tab", { name: "Metric" }).click();
  await expect(page.getByText("455 g butter")).toBeVisible();
  await expect(page.getByText("6 to 8 lemons")).toBeVisible();
});

test("recipe grid", async ({ page, picture }) => {
  await page.goto("/recipes/00000000-0000-4000-8000-000000000203");
  await page.getByRole("checkbox").first().check();
  await page.getByRole("tab", { name: "Grid" }).click();
  await picture("recipe-grid");
  await page.getByRole("tab", { name: "Recipe", exact: true }).click();
  await expect(page.getByRole("checkbox").first()).toBeChecked();
});

test("no grid when no step says what it uses", async ({ page }) => {
  await page.goto(LEMON_BARS);
  await expect(page.getByRole("tab", { name: "Double" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Grid" })).toHaveCount(0);
});

// Every test shares one family, so this can't save the copy.
test("make a copy", async ({ page, picture }) => {
  await page.goto(LEMON_BARS);
  await page.getByRole("link", { name: "Make a copy" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Made-up Lemon Bars (my version)");
  await expect(page.getByLabel("Whose recipe")).toHaveValue("Robin Example");
  await picture("recipe-copy");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Discard" }).click();
  await expect(page).toHaveURL(LEMON_BARS);
});
