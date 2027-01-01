"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MicIcon, PencilIcon, SquareIcon } from "lucide-react";

import { Heard } from "@/components/aloud/heard";
import { useRecording, type MicProblem } from "@/components/aloud/use-recording";
import { RecipeForm } from "@/components/recipe/recipe-form";
import { RecipeSaved } from "@/components/recipe/recipe-saved";
import { MissingForm } from "@/components/scan/missing-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, Spinner } from "@/components/ui/status";
import type { RecipeDraft } from "@/lib/models";
import { hasMissing, type MissingInfo } from "@/lib/recipe/missing";
import type { VoiceAnswer } from "@/lib/voice";

type Piece = { audio: Blob; text?: string; sending?: Promise<void> };
type Problem = { title: string; text: string; again: boolean };

type Stage =
  | { at: "asking" }
  | { at: "listening" }
  | { at: "no-mic"; why: MicProblem }
  | { at: "writing" }
  | { at: "failed"; problem: Problem }
  | { at: "missing"; draft: RecipeDraft; missing: MissingInfo; heard: string }
  | { at: "review"; draft: RecipeDraft; heard: string }
  | { at: "saved"; title: string; id: string };

const NOT_SENT: Problem = { title: "We couldn’t send your recording", text: "Check your connection and try again. Your recording is still here.", again: true };
const NOT_WRITTEN: Problem = { title: "We couldn’t write this down", text: "Something went wrong on our side. Your recording is still here, so you can try again.", again: true };
const NOTHING: Problem = { title: "We didn’t hear anything", text: "Hold the phone closer, or check that the microphone isn’t muted.", again: false };
const NOT_A_RECIPE: Problem = { title: "That didn’t sound like a recipe", text: "Read the title, the ingredients and the steps, then stop.", again: false };

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const words = (pieces: Piece[]) => pieces.flatMap((p) => p.text || []).join(" ");

async function send(piece: Piece, signal: AbortSignal) {
  const body = new FormData();
  body.append("audio", piece.audio);
  const res = await fetch("/api/voice/piece", { method: "POST", body, signal }).catch(() => null);
  const answer: { text?: string } | null = res?.ok ? await res.json().catch(() => null) : null;
  piece.text = answer?.text;
}

export function ReadAloud({ people }: { people: string[] }) {
  const [stage, setStage] = useState<Stage>({ at: "asking" });
  const [heard, setHeard] = useState("");
  const pieces = useRef<Piece[]>([]);
  const control = useRef<AbortController>(null);
  const finishing = useRef(false);

  const { start, stop, cancel, seconds, levels } = useRecording({
    onPiece: (audio) => {
      const piece: Piece = { audio };
      const mine = pieces.current;
      mine.push(piece);
      piece.sending = send(piece, control.current!.signal).then(() => {
        if (pieces.current === mine) setHeard(words(mine));
      });
    },
    onEnd: () => void finish(),
  });

  const listen = useCallback(async () => {
    control.current?.abort();
    control.current = new AbortController();
    pieces.current = [];
    finishing.current = false;
    setHeard("");
    setStage({ at: "asking" });
    const problem = await start();
    if (problem === "cancelled") return;
    setStage(problem ? { at: "no-mic", why: problem } : { at: "listening" });
  }, [start]);

  useEffect(() => {
    // The recording page listens as soon as it opens, as soon as the browser allows it.
    const t = window.setTimeout(() => void listen());
    return () => {
      window.clearTimeout(t);
      control.current?.abort();
    };
  }, [listen]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [stage.at]);

  const unsaved = stage.at !== "asking" && stage.at !== "no-mic" && stage.at !== "saved";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  async function finish() {
    if (finishing.current) return;
    finishing.current = true;
    setStage({ at: "writing" });
    await stop();
    await write();
  }

  async function write() {
    const { signal } = control.current!;
    setStage({ at: "writing" });
    await Promise.all(pieces.current.map((p) => p.sending));
    await Promise.all(pieces.current.filter((p) => p.text === undefined).map((p) => send(p, signal)));
    if (signal.aborted) return;
    if (pieces.current.some((p) => p.text === undefined)) return setStage({ at: "failed", problem: NOT_SENT });
    const said = words(pieces.current);
    setHeard(said);
    if (!said) return setStage({ at: "failed", problem: NOTHING });
    const res = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ said }),
      signal,
    }).catch(() => null);
    const answer: VoiceAnswer | null = res?.ok ? await res.json().catch(() => null) : null;
    if (signal.aborted) return;
    if (!answer) return setStage({ at: "failed", problem: NOT_SENT });
    if (answer.reason) return setStage({ at: "failed", problem: answer.reason === "not-a-recipe" ? NOT_A_RECIPE : NOT_WRITTEN });
    const { draft, missing } = answer;
    setStage(hasMissing(missing) ? { at: "missing", draft, missing, heard: said } : { at: "review", draft, heard: said });
  }

  if (stage.at === "asking") {
    return (
      <Centered>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Getting ready</h1>
        <p className="text-muted-foreground">If your browser asks to use the microphone, choose Allow.</p>
        <CancelLink />
      </Centered>
    );
  }

  if (stage.at === "no-mic") {
    const blocked = stage.why === "blocked";
    return (
      <div className="py-[3em]">
        <Empty
          icon={MicIcon}
          title={blocked ? "Turn on the microphone" : "We couldn’t find a microphone"}
          description={
            blocked
              ? "Your browser is blocking it. Open the site settings next to the web address, set Microphone to Allow, then try again."
              : "Plug one in, or open this page on your phone, then try again."
          }
        >
          <Button type="button" className="max-sm:w-full" onClick={() => void listen()}>
            Try again
          </Button>
          <TypeItIn />
        </Empty>
      </div>
    );
  }

  if (stage.at === "listening") {
    return (
      <Centered>
        <h1 className="text-2xl font-semibold tracking-[-0.015em]">Listening</h1>
        <p className="text-muted-foreground">Read the title, the ingredients, then the steps. Pause whenever you like.</p>
        <div aria-hidden className="flex h-[72px] items-center justify-center gap-[6px]">
          {levels.map((level, i) => (
            <span key={i} className="w-[6px] rounded-full bg-primary motion-reduce:h-[16px]!" style={{ height: 16 + level * 54 }} />
          ))}
        </div>
        <div role="timer" aria-label="Recording time" className="text-2xl font-semibold tabular-nums">
          {clock(seconds)}
        </div>
        {heard && <Heard title="Heard so far" text={heard} />}
        <Button type="button" className="w-full" onClick={() => void finish()}>
          <SquareIcon aria-hidden />
          Stop and write it down
        </Button>
        <CancelLink onClick={() => void cancel()} />
      </Centered>
    );
  }

  if (stage.at === "writing") {
    return (
      <Centered>
        <div role="status" className="flex flex-col items-center gap-[1.25em]">
          <Spinner className="size-[3.5em]" />
          <h1 className="text-2xl font-semibold tracking-[-0.015em]">Writing it down</h1>
          <p className="text-muted-foreground">Turning what you said into a recipe. This takes about 20 seconds.</p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/recipes/new">Cancel</Link>
        </Button>
      </Centered>
    );
  }

  if (stage.at === "failed") {
    const { title, text, again } = stage.problem;
    return (
      <div className="flex flex-col gap-[1.5em]">
        <Alert kind="error" title={title}>
          {text}
        </Alert>
        {heard && <Heard text={heard} />}
        <div className="flex flex-col gap-[0.5em] sm:flex-row">
          {again && (
            <Button type="button" onClick={() => void write()}>
              Try again
            </Button>
          )}
          <Button type="button" variant={again ? "outline" : "default"} onClick={() => void listen()}>
            <MicIcon aria-hidden />
            Record again
          </Button>
          <TypeItIn />
        </div>
      </div>
    );
  }

  if (stage.at === "missing") {
    return (
      <MissingForm
        draft={stage.draft}
        missing={stage.missing}
        people={people}
        heard={stage.heard}
        onDone={(draft) => setStage({ at: "review", draft, heard: stage.heard })}
      />
    );
  }

  if (stage.at === "saved") return <RecipeSaved id={stage.id} title={stage.title} again="Read another recipe" onAgain={() => void listen()} />;

  return (
    <RecipeForm
      heading="Review recipe"
      initial={stage.draft}
      people={people}
      heard={stage.heard}
      notice={
        <Alert title="Written down from your recording">
          Look it over before saving. Anything marked <b className="font-semibold">Check</b> was hard to hear.
        </Alert>
      }
      onSaved={(title, id) => setStage({ at: "saved", title, id })}
    />
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto flex max-w-[30em] flex-col items-center gap-[1.25em] py-[2em] text-center">{children}</div>;
}

function CancelLink({ onClick }: { onClick?: () => void }) {
  return (
    <Button asChild variant="ghost" className="w-full">
      <Link href="/recipes/new" onClick={onClick}>
        Cancel
      </Link>
    </Button>
  );
}

function TypeItIn() {
  return (
    <Button asChild variant="outline" className="max-sm:w-full">
      <Link href="/recipes/new">
        <PencilIcon aria-hidden />
        Type it in
      </Link>
    </Button>
  );
}
