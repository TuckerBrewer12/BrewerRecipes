import { describe, expect, it } from "vitest";

import { formatPhone, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each(["5555550100", "(555) 555-0100", "555.555.0100", "1 555 555 0100", "+1 (555) 555-0100", " 001 555 555 0100 "])(
    "reads %s as the same US number",
    (typed) => expect(normalizePhone(typed)).toBe("+15555550100"),
  );

  it.each(["+353 87 123 4567", "00353871234567"])("reads %s as an Irish number", (typed) =>
    expect(normalizePhone(typed)).toBe("+353871234567"),
  );

  it.each(["", "abc", "555-0100", "087 123 4567", "+1 555 0100", "555555010099", "+", "+12345678901234567"])(
    "refuses %j",
    (typed) => expect(normalizePhone(typed)).toBeNull(),
  );
});

describe("formatPhone", () => {
  it("writes US numbers the usual way and leaves others alone", () => {
    expect(formatPhone("+15555550100")).toBe("(555) 555-0100");
    expect(formatPhone("+353871234567")).toBe("+353871234567");
  });
});
