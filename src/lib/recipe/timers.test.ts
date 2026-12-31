import { expect, it } from "vitest";

import { clock, findTimers } from "./timers";

it.each([
  ["Bake at 450 for 12 minutes.", [720]],
  ["Bake for 30 to 40 minutes.", [1800]],
  ["Simmer 1 1/2 hours, stirring now and then.", [5400]],
  ["Chill 1½ hrs", [5400]],
  ["Let it rest an hour", [3600]],
  ["Bake at 425 for 15 minutes, then 400 for 25 more minutes.", [900]],
  ["Sear 90 seconds, then cook 5-7 min", [90, 300]],
  ["Add 2 cups flour", []],
])("%s", (text, want) => expect(findTimers(text).map((t) => t.seconds)).toEqual(want));

it("shows time like a kitchen clock", () => {
  expect(clock(65)).toBe("1:05");
  expect(clock(5400)).toBe("1:30:00");
});
