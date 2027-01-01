import { expect, test } from "../test";

test("home", async ({ page, picture }) => {
  await page.goto("/");
  await picture("home");
});

test("page that doesn't exist", async ({ page, picture }) => {
  await page.goto("/no-such-page");
  await picture("not-found");
});

test("account menu", async ({ page, picture }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await picture("account-menu", { whole: false });
});
