"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { CheckIcon } from "lucide-react";

import { cn } from "@/lib/utils";

function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "focus-outline size-[1.25em] shrink-0 cursor-pointer rounded-sm border border-input bg-background disabled:cursor-not-allowed disabled:opacity-50",
        "data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        <CheckIcon aria-hidden strokeWidth={3} className="size-[0.9em]" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

function CheckboxRow({
  count,
  children,
  ...props
}: React.ComponentProps<typeof CheckboxPrimitive.Root> & { count?: number }) {
  return (
    <label className="flex min-h-[48px] cursor-pointer items-center gap-[0.75em] leading-[1.4]">
      <Checkbox {...props} />
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="text-muted-foreground">{count}</span>}
    </label>
  );
}

export { Checkbox, CheckboxRow };
