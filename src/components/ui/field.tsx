"use client";

import * as React from "react";
import { OctagonAlertIcon } from "lucide-react";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

function Field({
  label,
  hideLabel = false,
  error,
  className,
  children,
}: {
  label: React.ReactNode;
  hideLabel?: boolean;
  error?: React.ReactNode;
  className?: string;
  children: React.ReactElement;
}) {
  const id = React.useId();
  const errorId = `${id}-error`;
  return (
    <div data-slot="field" className={className}>
      <label htmlFor={id} className={cn("mb-[0.4em] block font-medium", hideLabel && "sr-only")}>
        {label}
      </label>
      <Slot.Root id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
        {children}
      </Slot.Root>
      {error && (
        <p id={errorId} role="alert" className="mt-[0.5em] flex items-start gap-[0.4em] text-sm font-medium text-destructive">
          <OctagonAlertIcon aria-hidden className="size-[1.3em] shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export { Field };
