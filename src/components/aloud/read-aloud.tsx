"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { MissingForm } from "@/components/scan/missing-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Spinner } from "@/components/ui/status";
import { Textarea } from "@/components/ui/textarea";
import type { RecipeDraft } from "@/lib/models";
import { hasMissing, type MissingInfo } from "@/lib/recipe/missing";
import { MAX_SAID, type VoiceAnswer } from "@/lib/voice-answer";

type Problem = { title: string; text: string };

type Stage =
  | { at: "saying"; problem?: Problem }
  | { at: "writing" }
  | { at: "missing"; draft: RecipeDraft; missing: MissingInfo }
  | { at: "review"; draft: RecipeDraft }
  | { at: "saved"; title: string; id: string };

const NOT_SENT: Problem = { title: "We couldn’t send this", text: "Check your connection and try again." };
const NOT_WRITTEN: Problem = { title: "We couldn’t make the recipe", text: "Something went wrong on our side. Try again." };
const NOT_A_RECIPE: Problem = { title: "That didn’t sound like a recipe", text: "Add the ingredients and the steps, then try again." };

/** The phone's own dictation does the listening: browsers' speech recognition goes silent on iPhones (bugs.webkit.org/321436). */
export function ReadAloud({ people }: { people: string[] }) {
  const [stage, setStage] = useState<Stage>({ at: "saying" });
  const [said, setSaid] = useState("");
  const [started, setStarted] = useState(false);
  const control = useRef<AbortController>(null);

  useEffect(() => () => control.current?.abort(), []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage]);

  const unsaved = started && stage.at !== "saved";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  async function write(words: string) {
    const { signal } = (control.current = new AbortController());
    setSaid(words);
    setStage({ at: "writing" });
    const res = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ said: words }),
      signal,
    }).catch(() => null);
    const answer: VoiceAnswer | null = res?.ok ? await res.json().catch(() => null) : null;
    if (signal.aborted) return;
    if (!answer) return setStage({ at: "saying", problem: NOT_SENT });
    if (answer.reason) return setStage({ at: "saying", problem: answer.reason === "not-a-recipe" ? NOT_A_RECIPE : NOT_WRITTEN });
    const { draft, missing } = answer;
    setStage(hasMissing(missing) ? { at: "missing", draft, missing } : { at: "review", draft });
  }

  function again() {
    setSaid("");
    setStarted(false);
    setStage({ at: "saying" });
  }

  if (stage.at === "saying") {
    return (
      <form
        className="flex flex-col gap-[1.25em]"
        onSubmit={(e) => {
          e.preventDefault();
          const box = e.currentTarget.elements.namedItem("said") as HTMLTextAreaElement;
          if (box.value.trim()) void write(box.value.trim());
          else box.focus();
        }}
      >
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">Read a recipe aloud</h1>
          <p className="mt-[0.4em] text-muted-foreground">
            <span className="pointer-fine:hidden">Tap the box, then the microphone on your keyboard, and read.</span>
            <span className="hidden pointer-fine:inline">Use your computer’s dictation, or type.</span>
          </p>
        </div>
        {stage.problem && (
          <Alert kind="error" title={stage.problem.title}>
            {stage.problem.text}
          </Alert>
        )}
        <Field label="Your recipe">
          {/* Left to the browser while someone talks: setting its value would break up the dictation. */}
          <Textarea name="said" defaultValue={said} maxLength={MAX_SAID} autoComplete="off" className="min-h-[12em]" onInput={() => setStarted(true)} />
        </Field>
        <div className="flex flex-col gap-[0.5em] sm:flex-row">
          <Button type="submit">Make the recipe</Button>
          <Button asChild variant="ghost">
            <Link href="/recipes/new">Cancel</Link>
          </Button>
        </div>
      </form>
    );
  }

  if (stage.at === "writing") {
    return (
      <div className="mx-auto flex max-w-[30em] flex-col items-center gap-[1.25em] py-[2em] text-center">
        <div role="status" className="flex flex-col items-center gap-[1.25em]">
          <Spinner className="size-[3.5em]" />
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">Making the recipe</h1>
        </div>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={() => {
            control.current?.abort();
            setStage({ at: "saying" });
          }}
        >
          Cancel
        </Button>
      </div>
    );
  }

  if (stage.at === "missing") {
    return <MissingForm draft={stage.draft} missing={stage.missing} people={people} heard={said} onDone={(draft) => setStage({ at: "review", draft })} />;
  }

  if (stage.at === "saved") return <RecipeSaved id={stage.id} title={stage.title} again="Read another recipe" onAgain={again} />;

  return (
    <RecipeForm
      heading="Review recipe"
      initial={stage.draft}
      people={people}
      heard={said}
      notice={<Alert title="Look it over before saving" />}
      onSaved={(title, id) => setStage({ at: "saved", title, id })}
    />
  );
}
