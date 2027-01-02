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

test("original card", async ({ page, picture }) => {
  await page.goto("/brand-kit");
  await page.getByRole("button", { name: "View original card, back" }).click();
  const photo = page.getByRole("dialog").getByRole("img", { name: "Back of the card" });
  await expect(photo).toBeVisible();
  await picture("original-card", { whole: false });
  await page.getByRole("button", { name: "Zoom in" }).last().click();
  await expect(photo).toHaveAttribute("style", "width: 150%;");
  await page.getByRole("tab", { name: "Front" }).click();
  await expect(page.getByRole("dialog").getByRole("img", { name: "Front of the card" })).toBeVisible();
});
