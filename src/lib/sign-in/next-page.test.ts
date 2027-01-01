import { expect, it } from "vitest";

import { nextPage } from "./next-page";

it("keeps a page on this site", () => {
  expect(nextPage("/recipes/12?view=grid")).toBe("/recipes/12?view=grid");
});

it.each([undefined, ["/a"], "", "recipes", "https://evil.test", "//evil.test", "/\\evil.test", "/.//evil.test", "/\t/evil.test", "/login?next=/login"])(
  "goes to the start instead of %j",
  (value) => expect(nextPage(value)).toBe("/"),
);
