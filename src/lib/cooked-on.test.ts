import { describe, expect, it } from "vitest";

import { canHaveCookedOn, localDay } from "@/lib/cooked-on";

const now = new Date("2027-01-15T20:00:00Z"); // already the 16th in the easternmost places

describe("localDay", () => {
  it("is the day where the person is", () => {
    const evening = new Date("2027-01-15T05:00:00Z");
    expect(localDay(evening, "America/Los_Angeles")).toBe("2027-01-14");
    expect(localDay(evening, "Europe/Dublin")).toBe("2027-01-15");
  });
});

describe("canHaveCookedOn", () => {
  it("takes today, wherever that is, and any day before it", () => {
    for (const day of ["2027-01-16", "2027-01-15", "2026-02-28", "1985-12-25"]) expect(canHaveCookedOn(day, now)).toBe(true);
  });

  it("refuses days that haven't come yet", () => {
    expect(canHaveCookedOn("2027-01-17", now)).toBe(false);
  });

  it("refuses anything that isn't a day", () => {
    for (const day of ["", "2026-02-30", "2026-13-01", "0026-01-01", "today", "2026-1-5", null, undefined, 20260101]) expect(canHaveCookedOn(day, now)).toBe(false);
  });
});
