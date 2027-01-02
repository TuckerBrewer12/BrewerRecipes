import type { Page } from "@playwright/test";

import { expect, test } from "../test";

test.use({ signedIn: false });

async function tryNumber(page: Page, number: string) {
  await page.getByLabel("Phone number").fill(number);
  await page.getByRole("button", { name: /Continue|Try again/ }).click();
}

test("sign in", async ({ page, picture }) => {
  await page.goto("/login");
  await picture("sign-in");
});

test("not a phone number", async ({ page, picture }) => {
  await page.goto("/login");
  await tryNumber(page, "555");
  await expect(page.getByText("Enter all 10 digits.")).toBeVisible();
  await picture("sign-in-not-a-number");
});

test("not on the family list", async ({ page, picture }) => {
  await page.goto("/login");
  await tryNumber(page, "(555) 555-0199");
  await expect(page.getByText("Need to be added?")).toBeVisible();
  await picture("sign-in-not-on-list");
});

test("a member with a password", async ({ page, picture }) => {
  await page.goto("/login");
  await tryNumber(page, "(555) 555-0106");
  await expect(page.getByLabel("Password")).toBeFocused();
  await picture("sign-in-password");

  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("That password isn’t right.")).toBeVisible();
  await picture("sign-in-wrong-password");

  await page.getByLabel("Password").fill("made-up password");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveURL("/");
});

test("too many tries", async ({ page, picture }) => {
  await page.goto("/login");
  // Ten wrong numbers, then the one that is refused.
  for (let i = 0; i <= 10; i++) {
    const answer = page.waitForResponse((response) => response.request().method() === "POST");
    await tryNumber(page, `(555) 555-01${80 + i}`);
    await answer;
    await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  }
  await expect(page.getByText("Too many tries")).toBeVisible();
  await picture("sign-in-too-many-tries");
});
