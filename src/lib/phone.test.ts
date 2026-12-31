import { expect, it } from "vitest";

import { formatPhone, normalizePhone } from "./phone";

it.each([
  ["(501) 555-0100", "+15015550100"],
  ["1 501 555 0100", "+15015550100"],
  ["+1 501-555-0100", "+15015550100"],
  ["+353 87 123 4567", "+353871234567"],
  ["+353 (0)87 123 4567", "+353871234567"],
  ["00353 87 123 4567", "+353871234567"],
  ["087 123 4567", "+353871234567"],
  ["555-0100", null],
  ["+1 501", null],
  ["", null],
])("%s → %s", (input, want) => expect(normalizePhone(input)).toBe(want));

it("shows numbers the way people write them", () => {
  expect(formatPhone("+15015550100")).toBe("(501) 555-0100");
  expect(formatPhone("+353871234567")).toBe("+353 87 123 4567");
});
