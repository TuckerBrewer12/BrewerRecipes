import { expect, test } from "../test";

const PIE_POST = "/posts/00000000-0000-4000-8000-000000000301";

test("post with all its comments", async ({ page, picture }) => {
  await page.goto(PIE_POST);
  await expect(page.getByRole("heading", { name: "4 comments" })).toBeVisible();
  await picture("post");
});

test("choosing a reaction", async ({ page, picture }) => {
  await page.goto(PIE_POST);
  await page.getByRole("button", { name: "React", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await picture("react", { whole: false });
});

test("deleting your own comment asks first", async ({ page, picture }) => {
  await page.goto(PIE_POST);
  // Each Robin wrote one, and sees the button only on that one.
  await page.getByRole("button", { name: "Delete Robin Example’s comment" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await picture("delete-comment", { whole: false });
});
