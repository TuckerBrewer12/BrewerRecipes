"use client";

import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { AddPhotos } from "@/components/scan/add-photos";
import { MissingForm } from "@/components/scan/missing-form";
import { usePhotos } from "@/components/scan/use-photos";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PhotoGrid } from "@/components/ui/photos";
import { Working } from "@/components/ui/status";
import { emptyDraft, type RecipeDraft } from "@/lib/models";
import { hasMissing, type MissingInfo } from "@/lib/recipe/missing";
import type { ScanAnswer } from "@/lib/scan";

type Problem = { title: string; text: string };

/** What is on the page while a recipe is being reviewed, to come back to if reading it again doesn't work. */
type Review = { at: "review"; draft: RecipeDraft; readFrom?: string; warnings?: string[] };

type Stage =
  | { at: "add" }
  | { at: "working"; title: string; text: string; back?: Review }
  | { at: "failed"; problem: Problem; back?: Review }
  | { at: "missing"; draft: RecipeDraft; missing: MissingInfo; readFrom: string; warnings: string[] }
  | Review
  | { at: "saved"; title: string; id: string };

const NOT_SENT: Problem = { title: "We couldn’t send your photos", text: "Check your connection and try again. Your photos are still here." };
const UNREADABLE: Problem = { title: "We couldn’t read this recipe", text: "The photo may be blurry, dark or cut off. Your photos are still here." };
const NOT_A_RECIPE: Problem = {
  title: "We couldn’t find a recipe in these photos",
  text: "Try a photo that shows the whole card. Your photos are still here.",
};

export function ScanRecipe({ people }: { people: string[] }) {
  const { photos, add, addAndSend, remove, clear, upload } = usePhotos();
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
  async function withPhotos(working: Problem, next: (paths: string[], signal: AbortSignal) => Promise<Stage>, back?: Review) {
    const control = new AbortController();
    running.current = control;
    setStage({ at: "working", ...working, back });
    const result = await upload(control.signal).then(
      (paths) => next(paths, control.signal),
      (): Stage => ({ at: "failed", problem: NOT_SENT, back }),
    );
    if (!control.signal.aborted) setStage(result);
  }

  const read = (back?: Review) =>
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
        if (!answer || answer.reason) return { at: "failed", problem: answer?.reason === "not-a-recipe" ? NOT_A_RECIPE : UNREADABLE, back };
        const { draft, missing, warnings } = answer;
        return hasMissing(missing) ? { at: "missing", draft, missing, readFrom: count, warnings } : { at: "review", draft, readFrom: count, warnings };
      },
      back,
    );

  const typeItIn = () =>
    withPhotos({ title: "Keeping your photos", text: "They’ll be saved with the recipe." }, async (paths) => ({
      at: "review",
      draft: { ...emptyDraft(), originalImagePaths: paths },
    }));

  const cancel = () => {
    running.current?.abort();
    setStage((stage.at === "working" && stage.back) || { at: "add" });
  };

  if (stage.at === "add") return <AddPhotos photos={photos} onAdd={add} onRemove={remove} onDone={() => void read()} />;

  if (stage.at === "working") {
    return (
      <div className="flex flex-col gap-[1.5em]">
        <Working>
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">{stage.title}</h1>
        </Working>
        <p className="text-muted-foreground">{stage.text}</p>
        <PhotoGrid photos={photos} />
        <Button type="button" variant="outline" className="sm:self-start" onClick={cancel}>
          Cancel
        </Button>
      </div>
    );
  }

  if (stage.at === "failed") {
    const { back } = stage;
    return (
      <div className="flex flex-col gap-[1.5em]">
        <Alert kind="error" title={stage.problem.title}>
          {stage.problem.text}
        </Alert>
        <PhotoGrid photos={photos} />
        <div className="flex flex-col gap-[0.5em] sm:flex-row">
          <Button type="button" onClick={() => void read(back)}>
            Try again
          </Button>
          {back && (
            <Button type="button" variant="outline" onClick={() => setStage(back)}>
              Back to the recipe
            </Button>
          )}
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
    const { readFrom, warnings } = stage;
    return (
      <MissingForm
        draft={stage.draft}
        missing={stage.missing}
        people={people}
        photoUrls={urls}
        onDone={(draft) => setStage({ at: "review", draft, readFrom, warnings })}
      />
    );
  }

  if (stage.at === "saved") {
    return (
      <RecipeSaved
        id={stage.id}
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
    <RecipeForm
      heading={stage.warnings ? "Review recipe" : "Type in the recipe"}
      initial={stage.draft}
      people={people}
      photos={{
        urls,
        paths: photos.flatMap((p) => p.path ?? []),
        onAdd: addAndSend,
        onReadAgain: (draft) => void read({ ...stage, draft }),
      }}
      notice={stage.readFrom && stage.warnings && <ReadNotice count={stage.readFrom} warnings={stage.warnings} />}
      onSaved={(title, id) => setStage({ at: "saved", title, id })}
    />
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
