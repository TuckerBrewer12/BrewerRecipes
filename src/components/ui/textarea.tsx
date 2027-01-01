import * as React from "react";

import { fieldStyles } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldStyles, "field-sizing-content min-h-[4em] resize-y py-[0.55em] leading-[1.45]", className)}
      {...props}
    />
  );
}

export { Textarea };
