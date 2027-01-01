import { expect, test } from "../test";

// Every test shares one family, so nothing here may really add, remove or restore anyone.
test.describe("as an admin", () => {
  test.use({ admin: true });
  test.beforeEach(({ page }) => page.goto("/admin"));

  test("admin", async ({ picture }) => {
    await picture("admin");
  });

  test("number already added", async ({ page, picture }) => {
    await page.getByLabel("Name").fill("Cousin Example");
    await page.getByLabel("Phone number").fill("(555) 555-0101");
    await page.getByRole("button", { name: "Add member" }).click();
    await expect(page.getByText("Robin Example already has this number.")).toBeVisible();
    await picture("admin-number-taken", { whole: false });
  });

  test("remove someone", async ({ page, picture }) => {
    await page.getByRole("button", { name: "Remove Robin Example" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await picture("admin-remove", { whole: false });
  });

  test("account menu", async ({ page, picture }) => {
    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.getByRole("menuitem", { name: "Admin" })).toBeVisible();
    await picture("admin-account-menu", { whole: false });
  });
});

test("everyone else is sent home", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL("/");
});
