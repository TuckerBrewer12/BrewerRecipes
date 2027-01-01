import type { RecipeRef } from "@/lib/models";

/** A meal set aside while the person adds its recipe. `postId` is there when it is an edit. */
export type WaitingMeal = {
  memberId: string;
  postId?: string;
  caption: string;
  photos: { id: string; blob?: Blob; url: string; path?: string }[];
  recipes: RecipeRef[];
  search: string;
  logCook: boolean;
  savedAt: number;
};

const LASTS = 24 * 60 * 60 * 1000;

/** Runs one request on the only record in the browser's own database, which can hold photos and survives a reload. */
function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("family-recipes", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("meal");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result;
      const change = database.transaction("meal", mode);
      const request = run(change.objectStore("meal"));
      change.oncomplete = () => {
        database.close();
        resolve(request.result);
      };
      change.onabort = () => {
        database.close();
        reject(change.error);
      };
    };
  });
}

export async function setMealAside(meal: Omit<WaitingMeal, "savedAt">) {
  await withStore("readwrite", (store) => store.put({ ...meal, savedAt: Date.now() }, "waiting"));
}

/** Null if there isn't one, or it is over a day old. */
export async function waitingMeal(): Promise<WaitingMeal | null> {
  const meal: WaitingMeal | undefined = await withStore("readonly", (store) => store.get("waiting")).catch(() => undefined);
  return meal && Date.now() - meal.savedAt < LASTS ? meal : null;
}

export async function forgetWaitingMeal() {
  await withStore("readwrite", (store) => store.delete("waiting")).catch(() => undefined);
}
