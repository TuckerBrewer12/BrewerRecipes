import * as React from "react";

import { cn } from "@/lib/utils";

/** Goes around the nearest `relative` box. It is drawn, because CSS dashes are too short to see well. */
function DashedOutline() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      <rect width="100%" height="100%" rx="6" fill="none" className="stroke-input" strokeWidth="1.5" strokeDasharray="5 4" />
    </svg>
  );
}

/** For adding one more of something. */
function DashedButton({ className, children, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "focus-outline relative inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-[0.25em] rounded-md px-[0.7em] text-sm font-medium text-muted-foreground hover:text-foreground disabled:pointer-events-none disabled:opacity-50 [&>svg:not(:first-child)]:size-[1.1em]",
        className,
      )}
      {...props}
    >
      <DashedOutline />
      {children}
    </button>
  );
}

export { DashedButton, DashedOutline };
