// What someone was in the middle of, kept on their own device so leaving a page doesn't lose it.
// Private browsing or full storage only means it isn't kept: nothing here throws.

export function readKept<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export function writeKept(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Not kept.
  }
}

/** Where someone is in a recipe they are cooking. */
export type Cooking = { step: number; steps: number; title: string; /** "people=12" */ size: string; /** "for 12" */ sizeText: string; timers: CookTimer[]; at: number };
export type CookTimer = { key: string; label: string; step: number; endsAt: number; rang: boolean };

/** Null if they never started, finished, or it was so long ago that they are cooking it afresh. */
export function readCooking(recipeId: string): Cooking | null {
  const c = readKept<Cooking>(`cooking:${recipeId}`);
  return c && Date.now() - c.at < 12 * 3600_000 ? c : null;
}
/** The one they touched last, if they got anywhere with it. */
export function cookingNow(only?: string): (Cooking & { id: string }) | null {
  try {
    const ids = only ? [only] : Object.keys(localStorage).flatMap((k) => (k.startsWith("cooking:") ? [k.slice(8)] : []));
    const all = ids.flatMap((id) => {
      const c = readCooking(id);
      return c?.title && (c.step > 0 || c.timers.length) ? [{ ...c, id }] : [];
    });
    return all.sort((a, b) => b.at - a.at)[0] ?? null;
  } catch {
    return null;
  }
}
export const writeCooking = (recipeId: string, c: Cooking | null) => writeKept(`cooking:${recipeId}`, c);

// Photos are too big for localStorage, so they go in a small IndexedDB table: id → file.
let opening: Promise<IDBDatabase> | undefined;
function table(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  opening ??= new Promise((resolve, reject) => {
    const open = indexedDB.open("kept", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("photos");
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  return opening.then((d) => d.transaction("photos", mode).objectStore("photos"));
}
const done = <T,>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

/** True once the photo is safely kept. */
export async function keepPhoto(id: string, file: File): Promise<boolean> {
  return table("readwrite").then((t) => done(t.put(file, id))).then(() => true, () => false);
}
export async function keptPhoto(id: string): Promise<File | null> {
  return table("readonly").then((t) => done<File | undefined>(t.get(id))).then((f) => f ?? null, () => null);
}
export async function dropPhotos(ids: string[]) {
  await table("readwrite").then((t) => ids.forEach((id) => t.delete(id)), () => {});
}
