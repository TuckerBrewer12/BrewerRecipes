"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2Icon, MicIcon, SquareIcon } from "lucide-react";

import { Back, Heading } from "@/components/back";
import { RecipeEditor } from "@/components/recipe/editor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { readKept, writeKept } from "@/lib/kept";
import { emptyDraft, type RecipeDraft } from "@/lib/models";

type Mode = "type" | "voice";

export function NewRecipe({ initialMode, people, me, storageKey }: { initialMode: Mode; people: string[]; me: string; storageKey: string }) {
  const mode = initialMode;
  // One of each, so switching between typing and reading aloud loses neither.
  const [drafts, setDrafts] = useState<Record<Mode, RecipeDraft | null>>({ type: initialMode === "type" ? emptyDraft(me) : null, voice: null });
  const [restored, setRestored] = useState<Mode[]>([]);
  // The editor takes its starting text once, so a new number makes it start again.
  const [version, setVersion] = useState(0);
  const draft = drafts[mode];
  const setDraft = (d: RecipeDraft | null, m = mode) => {
    setDrafts((all) => ({ ...all, [m]: d }));
    writeKept(`${storageKey}:${m}`, d);
  };

  // Typing that was never saved comes back after leaving the page.
  useEffect(() => {
    const kept = { type: readKept<RecipeDraft>(`${storageKey}:type`), voice: readKept<RecipeDraft>(`${storageKey}:voice`) };
    if (!kept.type && !kept.voice) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists in the browser
    setDrafts((now) => ({ type: kept.type ?? now.type, voice: kept.voice ?? now.voice }));
    setRestored((["type", "voice"] as const).filter((m) => kept[m]));
    setVersion((v) => v + 1);
  }, [storageKey]);

  const startOver = () => {
    setDraft(null);
    if (mode === "type") setDrafts((all) => ({ ...all, type: emptyDraft(me) }));
    setTranscript(null);
    setRestored((r) => r.filter((m) => m !== mode));
    setVersion((v) => v + 1);
  };
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: rec.mimeType || "audio/webm" });
        setBusy("Writing it down…");
        try {
          const body = new FormData();
          body.append("audio", new File([blob], "recipe.webm", { type: blob.type }));
          const res = await fetch("/api/voice", { method: "POST", body });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error ?? "Something went wrong.");
          setTranscript(json.transcript);
          setDraft({ ...json.draft, ownerName: json.draft.ownerName || me }, "voice");
        } catch (e) {
          setError(e instanceof Error ? e.message : "Something went wrong.");
        } finally {
          setBusy(null);
        }
      };
      rec.start();
      recorder.current = rec;
      setRecording(true);
    } catch {
      setError("Couldn’t use the microphone. Check that the browser is allowed to use it.");
    }
  }

  function stopRecording() {
    recorder.current?.stop();
    setRecording(false);
  }

  if (draft) {
    return (
      <RecipeEditor
        key={`${mode}${version}`}
        title={mode === "voice" ? "Check what we heard" : "Type it in"}
        initial={draft}
        people={people}
        cancelHref="/add"
        notice={
          <>
            {restored.includes(mode) && (
              <Alert title="This is what you had not saved yet">
                <Button type="button" variant="outline" onClick={startOver}>
                  Start over
                </Button>
              </Alert>
            )}
            {mode === "voice" && transcript && (
              <details className="rounded-[20px] border-2 border-input px-4 py-3">
                <summary className="min-h-9 cursor-pointer font-semibold">What we heard</summary>
                <p className="mt-2 whitespace-pre-line">{transcript}</p>
              </details>
            )}
          </>
        }
        onChange={setDraft}
        onSaved={() => writeKept(`${storageKey}:${mode}`, null)}
      />
    );
  }

  return (
    <>
      <Back href="/add" />
      <Heading sub="Read the name, the ingredients with amounts, then the steps. You can stop and think.">Say it out loud</Heading>
      {error && (
        <Alert kind="error" title="That did not work">
          <p className="text-muted-foreground">{error}</p>
        </Alert>
      )}
      <Button type="button" disabled={!!busy} onClick={recording ? stopRecording : startRecording}>
        {busy ? <Loader2Icon className="animate-spin" /> : recording ? <SquareIcon /> : <MicIcon />}
        {busy ?? (recording ? "Stop" : "Start talking")}
      </Button>
      {recording && <p role="status">Listening. Tap Stop when you are done.</p>}
    </>
  );
}
