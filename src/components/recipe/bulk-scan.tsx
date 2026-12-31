"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CameraIcon, CheckIcon, ImagesIcon, Link2Icon, Loader2Icon, RotateCwIcon, XIcon } from "lucide-react";

import { saveRecipeInPlace } from "@/app/actions/recipes";
import { RecipeEditor } from "@/components/recipe/editor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { needsALook } from "@/lib/recipe/crosscheck";
import { emptyDraft, newKey, type RecipeDraft } from "@/lib/models";
import { resizeImage } from "@/lib/resize-image";

const AT_ONCE = 4;
const MAX_PAGES = 6;

type Page = { url: string; file?: File };
type Item = {
  id: string;
  /** Names the folder its photos are kept in, so trying again replaces them. */
  scanId?: string;
  pages: Page[];
  status: "waiting" | "reading" | "read" | "failed" | "saving" | "saved";
  draft?: RecipeDraft;
  warnings: string[];
  error?: string;
  savedId?: string;
  /** Photos the server kept from a scan that could not be read. */
  savedPhotos?: string[];
};

// Vercel refuses requests over 4.5 MB, and /api/scan any photo over 3.5 MB. Shrink further only when needed.
async function fitRequest(files: File[]) {
  const fits = (fs: File[]) => fs.reduce((sum, f) => sum + f.size, 0) < 3_600_000;
  let out = files;
  for (const [side, quality] of [[1600, 0.7], [1300, 0.6]]) {
    if (fits(out)) return out;
    out = await Promise.all(files.map((f) => resizeImage(f, side, quality)));
  }
  if (!fits(out)) throw new Error("That photo is too big to send, and this browser couldn’t shrink it. Save it as a JPEG and add it again.");
  return out;
}

const looks = (i: Item) => (i.draft ? needsALook(i.draft, i.warnings) : 0);
const isRecipe = (i: Item) => Boolean(i.draft?.ingredients.length || i.draft?.steps.length) && i.draft?.title !== "Not a recipe";
const isClean = (i: Item) => i.status === "read" && isRecipe(i) && looks(i) === 0;

/** Photograph a whole stack of recipes. They read in the background, a few at a time, while you keep going. */
export function BulkScan({ people, storageKey }: { people: string[]; storageKey: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [started, setStarted] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const running = useRef(new Set<string>());

  const patch = (id: string, p: Partial<Item>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...p } : i)));

  // Recipes already read but not saved survive a refresh or a closed tab.
  useEffect(() => {
    let kept: Item[] = [];
    try {
      kept = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    } catch {
      // Nothing usable was kept.
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    setItems((now) => [...kept, ...now]);
    setLoaded(true);
  }, [storageKey]);
  useEffect(() => {
    if (!loaded) return;
    const keep = items
      .filter((i) => i.draft && (i.status === "read" || i.status === "saving"))
      .map((i) => ({ ...i, status: "read", pages: i.pages.filter((p) => !p.url.startsWith("blob:")).map((p) => ({ url: p.url })) }));
    try {
      localStorage.setItem(storageKey, JSON.stringify(keep));
    } catch {
      // Private browsing or full storage: scanning still works, it just won't survive a refresh.
    }
  }, [items, loaded, storageKey]);

  const unread = items.some((i) => i.status === "waiting" || i.status === "reading");
  useEffect(() => {
    if (!unread) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unread]);

  async function read(item: Item) {
    patch(item.id, { status: "reading", error: undefined });
    let result: Partial<Item>;
    let savedPhotos: string[] = [];
    try {
      const body = new FormData();
      if (item.scanId) body.append("scanId", item.scanId);
      for (const file of await fitRequest(item.pages.flatMap((p) => p.file ?? []))) body.append("images", file);
      const res = await fetch("/api/scan", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        savedPhotos = json.originalImagePaths ?? [];
        throw new Error(json.error);
      }
      const pages = (json.photoUrls as string[]).map((url) => ({ url }));
      result = { status: "read", draft: json.draft, warnings: json.warnings ?? [], pages: pages.length ? pages : item.pages };
    } catch (e) {
      result = { status: "failed", savedPhotos, error: (e instanceof Error && e.message) || "Couldn’t read this one." };
    }
    running.current.delete(item.id);
    patch(item.id, result);
  }

  // Keep a few reading at all times.
  useEffect(() => {
    if (!started) return;
    for (const item of items) {
      if (running.current.size >= AT_ONCE) break;
      if (item.status !== "waiting" || running.current.has(item.id)) continue;
      running.current.add(item.id);
      void read(item);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read only needs the item it is given
  }, [items, started]);

  async function add(list: FileList | null) {
    const files = [...(list ?? [])]; // copy now: clearing the input empties the live list
    for (const f of files) {
      const file = await resizeImage(f);
      setItems((all) => [...all, { id: newKey(), scanId: crypto.randomUUID?.(), pages: [{ file, url: URL.createObjectURL(file) }], status: "waiting", warnings: [] }]);
    }
  }

  // The back of a card, or page two.
  const joinToPrevious = (id: string) =>
    setItems((all) => {
      const n = all.findIndex((i) => i.id === id);
      const prev = all[n - 1];
      if (n < 1 || prev.status !== "waiting" || prev.pages.length + all[n].pages.length > MAX_PAGES) return all;
      return all.filter((_, i) => i !== n).map((i) => (i.id === prev.id ? { ...i, pages: [...i.pages, ...all[n].pages] } : i));
    });

  async function save(item: Item) {
    if (!item.draft) return;
    patch(item.id, { status: "saving", error: undefined });
    const r = await saveRecipeInPlace(item.draft).catch(() => ({ id: undefined, error: "Couldn’t save. Try again." }));
    patch(item.id, r.id ? { status: "saved", savedId: r.id } : { status: "read", error: r.error });
  }
  async function saveClean() {
    for (const i of items.filter(isClean)) await save(i);
  }

  const reviewing = items.find((i) => i.id === open);
  if (reviewing?.draft) {
    return (
      <div className="flex flex-wrap items-start gap-10">
        <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-2 md:sticky md:top-4 md:max-w-sm">
          {reviewing.pages.map((p, n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.url} src={p.url} alt={`Page ${n + 1} as photographed`} className="w-full rounded-xl border" onError={(e) => (e.currentTarget.hidden = true)} />
          ))}
        </div>
        <div className="min-w-0 flex-[999_1_30rem]">
          <RecipeEditor
            key={reviewing.id}
            initial={reviewing.draft}
            people={people}
            cancelHref="/recipes/scan"
            onCancel={() => setOpen(null)}
            onSaved={(id, draft) => {
              patch(reviewing.id, { status: "saved", savedId: id, draft });
              setOpen(null);
            }}
            notice={
              reviewing.warnings.length ? (
                <Alert kind="warning" title="Look at these first">
                  <ul className="flex flex-col gap-1">
                  {reviewing.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                </Alert>
              ) : undefined
            }
          />
        </div>
      </div>
    );
  }

  const count = (s: Item["status"]) => items.filter((i) => i.status === s).length;
  const clean = items.filter(isClean).length;
  const busy = started && unread;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Scan recipes</h1>
        <p className="max-w-prose text-base text-muted-foreground">
          Photograph as many as you like, one recipe per photo. Every photo is read twice, and anything the two readings disagree on is marked for you to check.
        </p>
      </div>

      <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Take a photo" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      <input ref={picker} type="file" accept="image/*" multiple aria-label="Choose photos" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="lg" onClick={() => camera.current?.click()}>
          <CameraIcon />
          Take a photo
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => picker.current?.click()}>
          <ImagesIcon />
          Choose photos
        </Button>
        {!started && count("waiting") > 0 && (
          <Button type="button" size="lg" onClick={() => setStarted(true)}>
            Read {count("waiting")} {count("waiting") === 1 ? "recipe" : "recipes"}
          </Button>
        )}
        {clean > 0 && (
          <Button type="button" size="lg" className="h-auto shrink whitespace-normal" onClick={saveClean}>
            <CheckIcon />
            Save the {clean} with nothing to check
          </Button>
        )}
      </div>

      {items.length > 0 && (
        <p role="status" className="text-base text-muted-foreground">
          {busy ? `Reading ${count("reading")}, ${count("waiting")} waiting. ` : ""}
          {count("read")} ready to look over, {count("saved")} saved.
        </p>
      )}

      <ul className="flex flex-col divide-y border-y empty:hidden">
        {items.map((item, n) => (
          <li key={item.id} className="flex flex-wrap items-center gap-4 py-3">
            <div className="flex -space-x-8">
              {item.pages.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.url} src={p.url} alt="" className="size-16 rounded-md border bg-muted object-cover" />
              ))}
            </div>
            <div className="min-w-0 flex-[1_1_9rem]">
              <p className="truncate font-display text-lg">{item.draft?.title || `Photo ${n + 1}`}</p>
              <p className="text-base text-muted-foreground">
                {item.status === "waiting" && (started ? "Waiting its turn" : "Ready to read")}
                {item.status === "reading" && "Reading…"}
                {item.status === "saving" && "Saving…"}
                {item.status === "saved" && "Saved"}
                {item.status === "read" && !item.error &&
                  (!isRecipe(item) ? (
                    <span className="text-warning">No recipe found in this photo</span>
                  ) : looks(item) ? (
                    <span className="text-warning">{looks(item)} {looks(item) === 1 ? "thing" : "things"} to check</span>
                  ) : (
                    "Both readings agree"
                  ))}
                {item.error && <span className="text-destructive">{item.error}</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {item.status === "waiting" && !started && n > 0 && items[n - 1].status === "waiting" && (
                <Button type="button" variant="ghost" size="sm" onClick={() => joinToPrevious(item.id)}>
                  <Link2Icon />
                  Same recipe as above
                </Button>
              )}
              {(item.status === "reading" || item.status === "saving") && <Loader2Icon className="m-2 size-5 animate-spin text-muted-foreground" />}
              {item.status === "failed" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    patch(item.id, { status: "read", error: undefined, draft: { ...emptyDraft(), originalImagePaths: item.savedPhotos ?? [] } });
                    setOpen(item.id);
                  }}
                >
                  Type it in
                </Button>
              )}
              {item.status === "failed" && (
                <Button type="button" variant="outline" size="sm" onClick={() => patch(item.id, { status: "waiting" })}>
                  <RotateCwIcon />
                  Try again
                </Button>
              )}
              {item.status === "read" && (
                <Button type="button" variant="outline" size="sm" onClick={() => setOpen(item.id)}>
                  Look over
                </Button>
              )}
              {item.status === "saved" && (
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/recipes/${item.savedId}`}>Open</Link>
                </Button>
              )}
              {["waiting", "failed", "read"].includes(item.status) && (
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${item.draft?.title || `photo ${n + 1}`}`} onClick={() => setItems((all) => all.filter((i) => i.id !== item.id))}>
                  <XIcon />
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
