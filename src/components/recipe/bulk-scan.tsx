"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CameraIcon, ImageIcon, Trash2Icon } from "lucide-react";

import { Back, Heading, RowText } from "@/components/back";
import { RecipeEditor } from "@/components/recipe/editor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import * as scan from "@/lib/scan-queue";
import { isClean, isRecipe, looks } from "@/lib/scan-queue";

/** Photograph a whole stack of recipes. They read in the background, a few at a time, while you keep going. */
export function BulkScan({ people, storageKey }: { people: string[]; storageKey: string }) {
  const { items, started } = useSyncExternalStore(scan.subscribe, scan.getQueue, () => scan.EMPTY);
  const [open, setOpen] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => void scan.openQueue(storageKey), [storageKey]);

  const unread = items.some((i) => i.status === "waiting" || i.status === "reading");
  // Only a photo this device could not keep would be lost.
  const unkept = items.some((i) => (i.status === "waiting" || i.status === "reading") && i.pages.some((p) => !p.kept));
  useEffect(() => {
    if (!unkept) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unkept]);

  const add = (list: FileList | null) => scan.addPhotos([...(list ?? [])]); // copy now: clearing the input empties the live list

  const reviewing = items.find((i) => i.id === open);
  if (reviewing?.draft) {
    return (
      <div className="flex flex-col gap-6">
        <RecipeEditor
          key={reviewing.id}
          title={looks(reviewing) ? "Check this one" : "Look it over"}
          initial={reviewing.draft}
          people={people}
          cancelHref="/recipes/scan"
          stays
          onCancel={() => setOpen(null)}
          onChange={(draft) => scan.edit(reviewing.id, draft)}
          onSaved={(id, draft) => {
            scan.markSaved(reviewing.id, id, draft);
            setOpen(null);
          }}
          notice={
            <>
              {reviewing.pages.map((p, n) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p.url} src={p.url} alt={`Photo ${n + 1} of the card`} className="w-full rounded-[24px] border" onError={(e) => (e.currentTarget.hidden = true)} />
              ))}
              {reviewing.warnings.length > 0 && (
                <Alert kind="warning" title="Look at these first">
                  <ul className="flex flex-col gap-1 text-muted-foreground">
                    {reviewing.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </Alert>
              )}
            </>
          }
        />
      </div>
    );
  }

  const waiting = items.filter((i) => i.status === "waiting").length;
  const clean = items.filter(isClean).length;
  const busy = started && unread;

  return (
    <>
      <Back href="/add" />
      <Heading sub={busy ? "You can wait here, or take more photos." : items.length ? "One recipe in each photo." : "Of a card, a page or a book. One recipe in each photo."}>
        {busy ? "Reading your photos" : items.length ? "Your photos" : "Take a photo"}
      </Heading>

      <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Take a photo" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />
      <input ref={picker} type="file" accept="image/*" multiple aria-label="Choose photos" className="hidden" onChange={(e) => { void add(e.target.files); e.target.value = ""; }} />

      <ul className="flex flex-col divide-y border-b empty:hidden">
        {items.map((item, n) => (
          <li key={item.id} className="flex flex-col gap-3 py-6 first:pt-0">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {item.pages[0] && <img src={item.pages[0].url} alt="" className="size-[92px] shrink-0 rounded-[20px] border bg-muted object-cover" />}
              <div className="min-w-0">
                <p className="text-xl font-semibold">{item.draft?.title || `Photo ${n + 1}`}</p>
                {item.pages.length > 1 && <p className="text-muted-foreground">{item.pages.length === 2 ? "Front and back" : `${item.pages.length} photos`}</p>}
                <p role="status" className="text-muted-foreground">
                  {item.status === "waiting" && started && "Waiting its turn"}
                  {item.status === "reading" && "Reading now…"}
                  {item.status === "saving" && "Saving…"}
                  {item.status === "saved" && "Saved"}
                  {item.status === "read" && !item.error && (item.edited ? "You changed this. Not saved yet." : !isRecipe(item) ? "We did not see a recipe in this photo" : looks(item) ? <b className="text-foreground">{looks(item)} {looks(item) === 1 ? "thing" : "things"} to check</b> : "Ready to save")}
                  {item.error && <b className="text-foreground">{item.error}</b>}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 *:flex-auto">
              {item.status === "waiting" && !started && n > 0 && items[n - 1].status === "waiting" && (
                <Button type="button" variant="outline" onClick={() => scan.joinToPrevious(item.id)}>
                  It is the back of photo {n}
                </Button>
              )}
              {item.status === "failed" && (
                <>
                  <Button type="button" variant="outline" onClick={() => scan.retry(item.id)}>
                    Try again
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      scan.typeIn(item);
                      setOpen(item.id);
                    }}
                  >
                    Type it in
                  </Button>
                </>
              )}
              {item.status === "read" && (
                <Button type="button" variant="outline" onClick={() => setOpen(item.id)}>
                  {looks(item) ? "Check it" : "Look at it"}
                </Button>
              )}
              {item.status === "saved" && (
                <Button asChild variant="outline">
                  <Link href={`/recipes/${item.savedId}`}>Open it</Link>
                </Button>
              )}
              {["waiting", "failed", "read"].includes(item.status) && (
                <Button type="button" variant="outline" aria-label={`Remove ${item.draft?.title || `photo ${n + 1}`}`} onClick={() => scan.remove(item.id)}>
                  <Trash2Icon />
                  Remove
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-3">
        <Button type="button" variant="row" onClick={() => camera.current?.click()}>
          <CameraIcon />
          <RowText>{items.length ? "Take another photo" : "Take a photo"}</RowText>
        </Button>
        <Button type="button" variant="row" onClick={() => picker.current?.click()}>
          <ImageIcon />
          <RowText>Pick from my phone</RowText>
        </Button>
      </div>
      {!started && waiting > 0 && (
        <Button type="button" onClick={scan.start}>
          Read {waiting} {waiting === 1 ? "recipe" : "recipes"}
        </Button>
      )}
      {clean > 0 && (
        <Button type="button" onClick={scan.saveClean}>
          {clean === 1 ? "Save the one that is ready" : `Save the ${clean} that are ready`}
        </Button>
      )}
    </>
  );
}
