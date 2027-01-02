import type { Page } from "@playwright/test";

import { dropPhotos, expect, test } from "../test";

const PHOTOS = ["screenshots/photos/photos/pie.jpg", "screenshots/photos/photos/slice.jpg"];

// Nothing here is posted: uploads are answered by the test, so the feed's pictures stay the same.
async function fillIn(page: Page) {
  await page.goto("/share?recipe=00000000-0000-4000-8000-000000000111");
  await page.getByTestId("photos").setInputFiles(PHOTOS);
  await expect(page.getByAltText("Photo 2")).toBeVisible();
  await page.getByLabel("Caption").fill("Berry pie for a made-up birthday.");
}

test("share a meal", async ({ page, picture }) => {
  await fillIn(page);
  await picture("share");
});

test("finding a recipe", async ({ page, picture }) => {
  await fillIn(page);
  await page.getByLabel("What did you make?").fill("example tom");
  await expect(page.getByRole("button", { name: "Example Tomato Soup" })).toBeVisible();
  await picture("share-find-recipe");
});

test("recipe that isn't on the site", async ({ page, picture }) => {
  await fillIn(page);
  await page.getByLabel("What did you make?").fill("Peach cobbler");
  await expect(page.getByText("“Peach cobbler” isn’t on the site yet")).toBeVisible();
  await picture("share-add-first");
});

test("posting", async ({ page, picture }) => {
  await page.route("**/api/posts/photo", () => {}); // never answers
  await fillIn(page);
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await picture("share-posting", { whole: false });
});

test("meal that couldn't be posted", async ({ page, picture }) => {
  await page.route("**/api/posts/photo", (route) => route.abort());
  await fillIn(page);
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Your meal wasn’t posted")).toBeVisible();
  await picture("share-failed");
});

test("edit a post", async ({ page, picture, largeText }) => {
  await page.goto(`/posts/00000000-0000-4000-8000-00000000030${largeText ? 4 : 2}/edit`);
  await expect(page.getByAltText("Photo 1")).toBeVisible();
  await picture("edit-post");
});

test("photos dropped on a meal", async ({ page, picture }) => {
  await page.goto("/share");
  await picture("share-start");
  await dropPhotos(page, PHOTOS);
  await expect(page.getByAltText(`Photo ${PHOTOS.length}`)).toBeVisible();
});
