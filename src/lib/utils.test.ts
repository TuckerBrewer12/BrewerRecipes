import { expect, it } from "vitest";

import { whoseTitle } from "./utils";

it("says whose recipe it is, once", () => {
  expect(whoseTitle("Lemon Bars", "Nana")).toBe("Nana’s Lemon Bars");
  expect(whoseTitle("Nana's Lemon Bars", "Nana")).toBe("Nana's Lemon Bars");
  expect(whoseTitle("Lemon Bars", null)).toBe("Lemon Bars");
});
