/** The longest a list gets. The database sends at most 1000 rows, and one extra is read to see if there are more. */
export const LONGEST = 900;

/** How many rows `?show=` asks for, starting at one page. */
export function howMany(show: string | string[] | undefined, page: number) {
  return Math.min(Math.max(Math.floor(Number(show)) || page, page), LONGEST);
}
