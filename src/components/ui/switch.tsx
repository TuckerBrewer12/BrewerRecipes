"use client";

import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

const track =
  "inline-flex h-[1.5625em] w-[2.8125em] shrink-0 items-center rounded-full p-[2px] transition-colors data-[state=checked]:bg-primary data-[state=unchecked]:bg-input";
const thumb =
  "block aspect-square h-full rounded-full bg-background shadow-sm transition-transform data-[state=checked]:translate-x-[1.25em]";

function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(track, "focus-outline cursor-pointer disabled:cursor-not-allowed disabled:opacity-50", className)}
      {...props}
    >
      <SwitchPrimitive.Thumb className={thumb} />
    </SwitchPrimitive.Root>
  );
}

function SwitchPicture({ checked }: { checked: boolean }) {
  const state = checked ? "checked" : "unchecked";
  return (
    <span aria-hidden data-state={state} className={track}>
      <span data-state={state} className={thumb} />
    </span>
  );
}

export { Switch, SwitchPicture };
