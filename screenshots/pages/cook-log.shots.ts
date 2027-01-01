import { expect, test } from "../test";

// From database/made-up-family.sql.
const id = (end: string) => `00000000-0000-4000-8000-000000000${end}`;
const LEMON_BARS = `/recipes/${id("201")}`;

test("cook log", async ({ page, picture }) => {
  await page.goto("/cook-log");
  await expect(page.getByText("Saturday, Feb 7, 2026")).toHaveCount(2);
  await picture("cook-log");
});

test("a member's profile", async ({ page, picture }) => {
  await page.goto("/cook-log");
  await page.getByRole("link", { name: "Robin Example" }).first().click();
  await expect(page.getByRole("heading", { name: "Robin Example" })).toBeVisible();
  await page.goto(`/members/${id("001")}`);
  await picture("profile");
  await page.getByRole("tab", { name: "Recipes" }).click();
  await expect(page.getByRole("heading", { name: "Made-up Pancakes" })).toBeVisible();
  await picture("profile-recipes");
  await page.getByRole("tab", { name: "Posts" }).click();
  await expect(page.getByRole("article")).toBeVisible();
  await picture("profile-posts");
});

test("a profile with nothing on it", async ({ page, picture }) => {
  await page.goto(`/members/${id("004")}`);
  await expect(page.getByText("What Alex Example makes will show up here.")).toBeVisible();
  await picture("profile-empty");
});

test("I made this", async ({ page, picture }) => {
  await page.clock.setFixedTime("2026-06-15T19:00:00Z"); // the date box starts on today
  await page.goto(LEMON_BARS);
  await page.getByRole("button", { name: "I made this" }).click();
  await expect(page.getByLabel("When")).toHaveValue("2026-06-15");
  await picture("made-this", { whole: false });
});

// The pictures share one database, so this opens an entry that is already there instead of adding one.
test("added to the cook log", async ({ page, picture, largeText }) => {
  await page.goto(`${LEMON_BARS}?just=made&cook=${id(largeText ? "402" : "401")}`);
  await expect(page.getByText("That’s 3 times for Made-up Lemon Bars.")).toBeVisible();
  await picture("cook-added", { whole: false });
});

test("someone else's entry isn't shown as yours", async ({ page }) => {
  await page.goto(`${LEMON_BARS}?just=made&cook=${id("403")}`);
  await expect(page.getByRole("heading", { name: "Cook notes" })).toBeVisible();
  await expect(page.getByText("Added to the cook log")).toBeHidden();
});
