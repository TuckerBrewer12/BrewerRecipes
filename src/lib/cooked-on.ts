/** The day it is for this person, as "2027-01-15". */
export const localDay = (now: Date, timeZone?: string) => now.toLocaleDateString("en-CA", { timeZone });

/** Whether `day` is a real "2027-01-15" date that has begun somewhere. It is already tomorrow in the easternmost places. */
export function canHaveCookedOn(day: unknown, now: Date): day is string {
  if (typeof day !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) && day <= localDay(now, "Pacific/Kiritimati");
}
