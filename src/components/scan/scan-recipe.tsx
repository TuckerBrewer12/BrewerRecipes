"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { AddPhotos } from "@/components/scan/add-photos";
import { CardPhotos } from "@/components/scan/card-photos";
import { MissingForm } from "@/components/scan/missing-form";
import { usePhotos } from "@/components/scan/use-photos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Working } from "@/components/ui/status";
import { emptyDraft, type RecipeDraft } from "@/lib/models";
import { hasMissing, type MissingInfo } from "@/lib/recipe/missing";
import type { ScanAnswer } from "@/lib/scan";

type Problem = { title: string; text: string };

type Stage =
  | { at: "add" }
  | { at: "working"; title: string; text: string }
  | { at: "failed"; problem: Problem }
  | { at: "missing"; draft: RecipeDraft; missing: MissingInfo; warnings: string[] }
  | { at: "review"; draft: RecipeDraft; warnings?: string[] }
  | { at: "saved"; title: string };

const NOT_SENT: Problem = { title: "We couldn’t send your photos", text: "Check your connection and try again. Your photos are still here." };
const UNREADABLE: Problem = { title: "We couldn’t read this recipe", text: "The photo may be blurry, dark or cut off. Your photos are still here." };
const NOT_A_RECIPE: Problem = {
  title: "We couldn’t find a recipe in these photos",
  text: "Try a photo that shows the whole card. Your photos are still here.",
};

export function ScanRecipe({ people }: { people: string[] }) {
  const { photos, add, remove, clear, upload } = usePhotos();
  const [stage, setStage] = useState<Stage>({ at: "add" });
  const running = useRef<AbortController>(null);
  const urls = photos.map((p) => p.url);
  const count = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
  const unsaved = photos.length > 0 && stage.at !== "saved";

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage.at]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  useEffect(() => () => running.current?.abort(), []);

  /** Sends the photos, then does the next thing with them, unless the person cancels. */
  async function withPhotos(working: Problem, next: (paths: string[], signal: AbortSignal) => Promise<Stage>) {
    const control = new AbortController();
    running.current = control;
    setStage({ at: "working", ...working });
    const result = await upload(control.signal).then(
      (paths) => next(paths, control.signal),
      (): Stage => ({ at: "failed", problem: NOT_SENT }),
    );
    if (!control.signal.aborted) setStage(result);
  }

  const read = () =>
    withPhotos(
      { title: `Reading ${count}`, text: "This can take a minute or so. Keep this page open. Nothing is added to the site until you save." },
      async (paths, signal) => {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paths }),
          signal,
        }).catch(() => null);
        const answer: ScanAnswer | null = res?.ok ? await res.json().catch(() => null) : null;
        if (!answer || answer.reason) return { at: "failed", problem: answer?.reason === "not-a-recipe" ? NOT_A_RECIPE : UNREADABLE };
        const { draft, missing, warnings } = answer;
        return hasMissing(missing) ? { at: "missing", draft, missing, warnings } : { at: "review", draft, warnings };
      },
    );

  const typeItIn = () =>
    withPhotos({ title: "Keeping your photos", text: "They’ll be saved with the recipe." }, async (paths) => ({
      at: "review",
      draft: { ...emptyDraft(), originalImagePaths: paths },
    }));

  const cancel = () => {
    running.current?.abort();
    setStage({ at: "add" });
  };

  const thumbnails = (
    <div className="grid grid-cols-3 gap-[0.5em]">
      {urls.map((url, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={url} src={url} alt={`Photo ${i + 1}`} className="aspect-3/4 w-full rounded-md bg-muted object-cover" />
      ))}
    </div>
  );

  if (stage.at === "add") return <AddPhotos photos={photos} onAdd={add} onRemove={remove} onDone={read} />;

  if (stage.at === "working") {
    return (
      <div className="flex flex-col gap-[1.5em]">
        <Working>
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">{stage.title}</h1>
        </Working>
        <p className="text-muted-foreground">{stage.text}</p>
        {thumbnails}
        <Button type="button" variant="outline" className="sm:self-start" onClick={cancel}>
          Cancel
        </Button>
      </div>
    );
  }

  if (stage.at === "failed") {
    return (
      <div className="flex flex-col gap-[1.5em]">
        <Alert kind="error" title={stage.problem.title}>
          {stage.problem.text}
        </Alert>
        {thumbnails}
        <div className="flex flex-col gap-[0.5em] sm:flex-row">
          <Button type="button" onClick={read}>
            Try again
          </Button>
          <Button type="button" variant="outline" onClick={() => setStage({ at: "add" })}>
            <ImageIcon aria-hidden />
            Change photos
          </Button>
          <Button type="button" variant="ghost" onClick={typeItIn}>
            Type it in
          </Button>
        </div>
      </div>
    );
  }

  if (stage.at === "missing") {
    const { warnings } = stage;
    return (
      <MissingForm
        draft={stage.draft}
        missing={stage.missing}
        people={people}
        photoUrls={urls}
        onDone={(draft) => setStage({ at: "review", draft, warnings })}
      />
    );
  }

  if (stage.at === "saved") {
    return (
      <RecipeSaved
        title={stage.title}
        again="Scan another recipe"
        onAgain={() => {
          clear();
          setStage({ at: "add" });
        }}
      />
    );
  }

  return (
    <>
      <h1 className="mb-[0.75em] text-2xl font-semibold tracking-[-0.015em]">{stage.warnings ? "Review recipe" : "Type in the recipe"}</h1>
      <RecipeForm
        initial={stage.draft}
        people={people}
        photos={<CardPhotos urls={urls} />}
        notice={stage.warnings && <ReadNotice count={count} warnings={stage.warnings} />}
        onSaved={(title) => setStage({ at: "saved", title })}
      />
    </>
  );
}

function ReadNotice({ count, warnings }: { count: string; warnings: string[] }) {
  return (
    <div className="flex flex-col gap-[0.75em]">
      <Alert title={`Read from ${count}`}>
        Look it over before saving. Anything marked <b className="font-semibold">Check</b> was hard to read.
      </Alert>
      {warnings.length > 0 && (
        <Alert kind="warning" title={warnings.length === 1 ? "1 thing to check" : `${warnings.length} things to check`}>
          <ul className="list-disc pl-[1.2em]">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </Alert>
      )}
    </div>
  );
}
