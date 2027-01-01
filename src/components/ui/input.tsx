import * as React from "react";

import { cn } from "@/lib/utils";

const fieldStyles =
  "focus-outline w-full min-w-0 rounded-md border border-input bg-background px-[0.65em] text-base shadow-xs placeholder:text-placeholder focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-2 aria-invalid:border-destructive";

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldStyles, "control-height", className)} {...props} />;
}

export { Input, fieldStyles };
