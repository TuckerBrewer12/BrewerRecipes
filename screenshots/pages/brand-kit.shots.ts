import { expect, test } from "../test";

test.beforeEach(({ page }) => page.goto("/brand-kit"));

test("brand kit", async ({ picture }) => {
  await picture("brand-kit");
});

test("dialog", async ({ page, picture }) => {
  await page.getByRole("button", { name: "Open the delete dialog" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await picture("dialog", { whole: false });
});

test("menu", async ({ page, picture }) => {
  await page.getByRole("button", { name: "Options" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await picture("menu", { whole: false });
});
