import * as React from "react";
import { ChevronDownIcon } from "lucide-react";

import { fieldStyles } from "@/components/ui/input";
import { cn } from "@/lib/utils";

function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select
        data-slot="native-select"
        className={cn(fieldStyles, "control-height cursor-pointer appearance-none pr-[2.25em]")}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[0.65em] size-[1em] -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}

export { NativeSelect };
