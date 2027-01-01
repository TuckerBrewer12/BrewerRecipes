"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ListIcon, MessageSquareIcon, TimerIcon } from "lucide-react";

import { RowLink, RowText } from "@/components/back";
import { Photo } from "@/components/photo";
import { AddDishPhoto } from "@/components/recipe/add-dish-photo";
import { Amounts, type Line } from "@/components/recipe/amounts";
import { MadeThis } from "@/components/recipe/made-this";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { readCooking, writeCooking, type CookTimer } from "@/lib/kept";
import { clock, findTimers } from "@/lib/recipe/timers";

type Props = {
  recipeId: string;
  title: string;
  photo: string | null;
  hasPhoto: boolean;
  /** "people=12", as links carry it */
  size: string;
  /** "for 12", as people read it */
  sizeText: string;
  ingredients: Line[];
  steps: { id: string; text: string; needs: Line[] }[];
};

/** Keeps the phone from going dark while someone's hands are covered in flour. */
function useScreenOn() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    const hold = async () => {
      if (document.visibilityState !== "visible" || !navigator.wakeLock) return;
      const got = await navigator.wakeLock.request("screen").catch(() => null); // refused on low battery
      if (gone) void got?.release();
      else {
        lock = got;
        setOn(got != null);
      }
    };
    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, []);
  return on;
}

export function CookMode({ recipeId, title, photo, hasPhoto, size, sizeText, ingredients, steps }: Props) {
  const [n, setN] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [timers, setTimers] = useState<CookTimer[]>([]);
  const [now, setNow] = useState(0);
  const audio = useRef<AudioContext | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [resumed, setResumed] = useState(false);
  /** What they tapped while a timer was still going. */
  const [leaving, setLeaving] = useState<"stop" | "finish" | null>(null);
  const router = useRouter();
  const staysOn = useScreenOn();

  // Pick up where they left off, timers included.
  useEffect(() => {
    const kept = readCooking(recipeId);
    /* eslint-disable react-hooks/set-state-in-effect -- localStorage only exists in the browser */
    // An edited recipe may have other steps now, but a timer that is running still counts.
    if (kept) {
      if (kept.steps === steps.length) {
        setN(kept.step);
        setResumed(kept.step > 0);
      }
      setTimers(kept.timers.filter((t) => t.step < steps.length));
      setNow(Date.now());
    }
    setLoaded(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [recipeId, steps.length]);
  useEffect(() => {
    if (loaded) writeCooking(recipeId, { step: n, steps: steps.length, title, size, sizeText, timers, at: Date.now() });
  }, [loaded, recipeId, n, steps.length, title, size, sizeText, timers]);

  const leave = (how: "stop" | "finish", sure = false) => {
    if (!sure && timers.some((t) => !t.rang)) return setLeaving(how);
    if (how === "finish") writeCooking(recipeId, null);
    router.push(`/recipes/${recipeId}?${size}`);
  };

  const done = n >= steps.length;
  const step = steps[Math.min(n, steps.length - 1)];
  const needs = showAll ? ingredients : step.needs;

  useEffect(() => {
    if (timers.every((t) => t.rang)) return;
    const tick = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (!timers.some((t) => !t.rang && t.endsAt <= time)) return;
      setTimers((all) => all.map((t) => (t.endsAt <= time ? { ...t, rang: true } : t)));
      const ctx = audio.current;
      if (ctx) {
        for (let i = 0; i < 6; i++) {
          const tone = ctx.createOscillator();
          const volume = ctx.createGain();
          tone.frequency.value = i % 2 ? 880 : 660;
          volume.gain.value = 0.25;
          tone.connect(volume).connect(ctx.destination);
          tone.start(ctx.currentTime + i * 0.35);
          tone.stop(ctx.currentTime + i * 0.35 + 0.25);
        }
      }
      navigator.vibrate?.([400, 200, 400]);
    }, 500);
    return () => clearInterval(tick);
  }, [timers]);

  function startTimer(key: string, label: string, seconds: number, time: number) {
    // Phones only allow sound that a tap set up.
    audio.current ??= new AudioContext();
    void audio.current.resume();
    setNow(time);
    setTimers((all) => [...all.filter((t) => t.key !== key), { key, label, step: n, endsAt: time + seconds * 1000, rang: false }]);
  }

  const go = (to: number) => {
    if (to >= steps.length && timers.some((t) => !t.rang) && leaving !== "finish") return setLeaving("finish");
    setN(to);
    setResumed(false);
    setLeaving(null);
    setShowAll(false);
    window.scrollTo(0, 0);
  };

  const bar = "sticky bottom-0 border-t bg-background pt-4 pb-[max(20px,env(safe-area-inset-bottom))]";
  const running = timers.some((t) => !t.rang);

  return (
    <main
      className="flex min-h-svh flex-col"
      onPointerDown={() => {
        // Phones only allow sound that a tap set up, and a timer brought back from before has had no tap yet.
        if (running) audio.current ??= new AudioContext();
      }}
    >
      <div className="page flex-1 gap-6">
        <Button type="button" variant="outline" className="self-start pl-4" onClick={() => (done ? go(steps.length - 1) : leave("stop"))}>
          <ChevronLeftIcon />
          {done ? `Back to step ${steps.length}` : "Leave cooking"}
        </Button>

        {leaving && running && (
          <Alert kind="error" title="A timer is still going">
            <p className="text-muted-foreground">{leaving === "finish" ? "Finishing stops it." : "It can’t ring once you leave this page."}</p>
            <Button type="button" variant="outline" onClick={() => setLeaving(null)}>
              Stay here
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (leaving === "stop") return leave("stop", true);
                setTimers([]);
                setN(steps.length);
                setLeaving(null);
              }}
            >
              {leaving === "finish" ? "Finish anyway" : "Leave anyway"}
            </Button>
          </Alert>
        )}

        {timers.map((t) =>
          t.rang ? (
            <Alert key={t.key} kind="error" title={`Step ${t.step + 1} is done`}>
              <p className="text-muted-foreground">Your {t.label} are up.</p>
              <Button type="button" onClick={() => setTimers((all) => all.filter((x) => x.key !== t.key))}>
                Got it
              </Button>
            </Alert>
          ) : (
            <section key={t.key} aria-label="Timer" className="flex flex-col gap-1 rounded-[20px] border-3 border-primary p-[18px]">
              <p>
                {t.label[0].toUpperCase() + t.label.slice(1)}, from step {t.step + 1}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-4xl font-bold tabular-nums">{clock((t.endsAt - now) / 1000)}</span>
                <Button type="button" variant="outline" onClick={() => setTimers((all) => all.filter((x) => x.key !== t.key))}>
                  Stop timer
                </Button>
              </div>
            </section>
          ),
        )}

        {done ? (
          <>
            <div className="flex flex-col gap-1">
              <h1 className="text-4xl font-bold tracking-[-0.02em]">Time to eat</h1>
              <p className="text-muted-foreground">
                You made {title} {sizeText}
              </p>
            </div>
            <Photo src={photo} className="h-60 w-full rounded-[24px]" eager />
            <div className="flex flex-col gap-3">
              <MadeThis recipeId={recipeId} title={title} />
              <AddDishPhoto recipeId={recipeId} hasPhoto={hasPhoto} />
              <RowLink href={`/recipes/${recipeId}/comments`} icon={<MessageSquareIcon />}>
                Write a comment
              </RowLink>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <p className="text-muted-foreground">
                {title} {sizeText}
              </p>
              <p className="text-2xl font-bold tracking-[-0.015em]">
                Step {n + 1} of {steps.length}
              </p>
            </div>
            {resumed && n > 0 && (
              <Button type="button" variant="outline" onClick={() => go(0)}>
                Start again from step 1
              </Button>
            )}
            <h1 aria-live="polite" className="text-3xl font-semibold">
              {step.text}
            </h1>
            {needs.length > 0 && (
              <section>
                <h2 className="text-xl font-bold">{showAll ? "All ingredients" : "For this step"}</h2>
                <Amounts lines={needs} />
              </section>
            )}
            <div className="flex flex-col gap-3">
              {findTimers(step.text).map((t, i) => (
                <Button key={i} type="button" variant="row" onClick={(e) => startTimer(`${step.id}:${i}`, t.label, t.seconds, performance.timeOrigin + e.timeStamp)}>
                  <TimerIcon />
                  <RowText>
                    Start {t.label}
                    {timers.some((x) => x.key === `${step.id}:${i}`) && " again"}
                  </RowText>
                </Button>
              ))}
              {ingredients.length > 0 && (
                <Button type="button" variant="row" aria-pressed={showAll} onClick={() => setShowAll((s) => !s)}>
                  <ListIcon />
                  <RowText>{showAll ? "Just this step" : "All ingredients"}</RowText>
                </Button>
              )}
            </div>
            {staysOn && <p className="text-muted-foreground">The screen stays on while you cook.</p>}
          </>
        )}
      </div>

      <div className={bar}>
        <div className="mx-auto flex max-w-[600px] gap-3 px-6">
          {done ? (
            <Button type="button" className="min-h-20" onClick={() => leave("finish", true)}>
              Done
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" className="min-h-20 flex-1 text-xl font-bold" disabled={n === 0} onClick={() => go(n - 1)}>
                Back
              </Button>
              <Button type="button" className="min-h-20 flex-[1.8]" onClick={() => go(n + 1)}>
                {n === steps.length - 1 ? "Finish" : "Next step"}
              </Button>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
