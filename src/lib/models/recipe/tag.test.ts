import { expect, it } from "vitest";

import { CATEGORIES } from "./category";
import { TAGS } from "./tag";

it("has no tag twice, none that a category already says, and no commas, which split tags in the form", () => {
  const lower = TAGS.map((t) => t.toLowerCase());
  expect(new Set(lower).size).toBe(lower.length);
  for (const c of CATEGORIES) expect(lower).not.toContain(c.toLowerCase());
  expect(TAGS.filter((t) => t.includes(","))).toEqual([]);
});
