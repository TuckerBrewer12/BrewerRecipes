const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Days since 1970, for a "2027-01-15" date. */
const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / (24 * HOUR);

/** How long ago a day was: "Today", "Yesterday", "Sunday", "Nov 17", or "Nov 17, 2025" in another year. With `weekday`, "Sunday, Nov 15". */
function dayName(date: string, today: string, weekday = false) {
  const ago = dayNumber(today) - dayNumber(date);
  // A day can start earlier where it was cooked than where it is read.
  if (ago <= 0) return "Today";
  if (ago === 1) return "Yesterday";
  const format = (options: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
  if (ago < 7 && !weekday) return format({ weekday: "long" });
  return format({ weekday: weekday ? "long" : undefined, month: "short", day: "numeric", year: date.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
}

/** When something happened, in a few words. `at` is a moment, or a plain date such as "2027-01-15". */
export function when(at: string, now: Date, { timeZone, weekday }: { timeZone?: string; weekday?: boolean } = {}) {
  const day = (moment: Date) => moment.toLocaleDateString("en-CA", { timeZone });
  if (/^\d{4}-\d{2}-\d{2}$/.test(at)) return dayName(at, day(now), weekday);
  const ago = now.getTime() - Date.parse(at);
  if (ago < MINUTE) return "Just now";
  if (ago < HOUR) return `${Math.floor(ago / MINUTE)}m`;
  if (ago < 24 * HOUR) return `${Math.floor(ago / HOUR)}h`;
  return dayName(day(new Date(at)), day(now), weekday);
}
