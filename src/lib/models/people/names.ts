const letters = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** How many letters have to be added, dropped or changed to get from one to the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, n) => n);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** The name as it is already spelled in the list, or as it was typed if it's new. */
export function knownName(people: string[], typed: string): string {
  return people.find((name) => letters(name) && letters(name) === letters(typed)) ?? typed.trim().replace(/\s+/g, " ");
}

/** The names that fit what was typed, and after them the ones a letter or so away, so nobody is added twice. */
export function findNames(people: string[], typed: string): string[] {
  const wanted = letters(typed);
  if (!wanted) return people;
  const fits = people.filter((name) => ` ${letters(name)}`.includes(` ${wanted}`));
  const slips = wanted.length < 4 ? 0 : wanted.length < 8 ? 1 : 2;
  const close = people.filter((name) => {
    const words = letters(name);
    return !fits.includes(name) && slips > 0 && [words, ...words.split(" ")].some((w) => distance(w, wanted) <= slips);
  });
  return [...fits, ...close];
}
