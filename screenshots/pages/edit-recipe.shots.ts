import { expect, test } from "../test";

// Every test shares one family, so nothing here may really save or delete the recipe.
const EDIT = "/recipes/00000000-0000-4000-8000-000000000201/edit";

test.describe("as an admin", () => {
  test.use({ admin: true });
  test.beforeEach(({ page }) => page.goto(EDIT));

  test("edit recipe", async ({ picture }) => {
    await picture("edit-recipe");
  });

  test("delete recipe", async ({ page, picture }) => {
    await page.getByRole("button", { name: "Delete recipe" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await picture("edit-recipe-delete", { whole: false });
  });
});

test("only whoever added it can open the form", async ({ page, largeText }) => {
  await page.goto(EDIT);
  const added = !largeText; // the member without large text added this recipe
  await expect(page).toHaveURL(added ? EDIT : EDIT.replace("/edit", ""));
});

test("back on the recipe after saving", async ({ page, picture }) => {
  const recipe = EDIT.replace("/edit", "");
  await page.goto(`${recipe}?just=edited`);
  await expect(page).toHaveURL(recipe); // so a reload doesn't say it again
  await picture("edit-recipe-saved", { whole: false });
});
