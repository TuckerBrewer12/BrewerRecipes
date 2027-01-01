import { describe, expect, it } from "vitest";

import { when } from "@/lib/when";

const now = new Date("2027-01-15T20:00:00Z"); // a Friday, noon in California
const at = (moment: string, timeZone = "America/Los_Angeles") => when(moment, now, { timeZone });

describe("when", () => {
  it("counts minutes and hours on the first day", () => {
    expect(at("2027-01-15T19:59:30Z")).toBe("Just now");
    expect(at("2027-01-15T19:40:00Z")).toBe("20m");
    expect(at("2027-01-15T18:00:00Z")).toBe("2h");
    expect(at("2027-01-14T21:00:00Z")).toBe("23h");
  });

  it("then names the day, then the date", () => {
    expect(at("2027-01-14T19:00:00Z")).toBe("Yesterday");
    expect(at("2027-01-10T20:00:00Z")).toBe("Sunday");
    expect(at("2027-01-08T20:00:00Z")).toBe("Jan 8");
    expect(at("2026-11-17T20:00:00Z")).toBe("Nov 17, 2026");
  });

  it("uses the reader's own days", () => {
    const evening = "2027-01-14T05:00:00Z"; // Wednesday night in California, Thursday morning in Ireland
    expect(at(evening)).toBe("Wednesday");
    expect(at(evening, "Europe/Dublin")).toBe("Yesterday");
  });

  it("names plain dates without moving them to another day", () => {
    expect(at("2027-01-15")).toBe("Today");
    expect(at("2027-01-16")).toBe("Today");
    expect(at("2027-01-14")).toBe("Yesterday");
    expect(at("2027-01-10")).toBe("Sunday");
  });

  it("gives the day and the date in a list of days", () => {
    const day = (date: string) => when(date, now, { weekday: true });
    expect(day("2027-01-15")).toBe("Today");
    expect(day("2027-01-14")).toBe("Yesterday");
    expect(day("2027-01-10")).toBe("Sunday, Jan 10");
    expect(day("2026-11-17")).toBe("Tuesday, Nov 17, 2026");
  });

  it("treats a clock that runs behind as just now", () => {
    expect(at("2027-01-15T20:00:10Z")).toBe("Just now");
  });
});
