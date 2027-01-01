import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 text-center outline-none transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6 [&_svg]:stroke-[2.4]",
  {
    variants: {
      variant: {
        default: "min-h-[68px] w-full rounded-full bg-primary px-6 py-3 text-xl font-bold text-primary-foreground hover:bg-primary/90",
        outline: "min-h-14 rounded-full border-2 border-input bg-background px-5 py-2 text-base font-semibold hover:bg-accent",
        row: "min-h-16 w-full justify-start gap-3.5 rounded-[20px] border-2 border-input bg-background px-4 py-3 text-left text-base font-semibold hover:bg-accent [&_svg:not([class*='size-'])]:size-7",
        white: "min-h-14 rounded-full bg-background py-2 pr-5 pl-4 text-base font-semibold shadow-[0_2px_8px_#00000029]",
        ghost: "min-h-14 rounded-full px-4 text-base font-semibold underline underline-offset-4",
      },
      size: { default: "", sm: "", lg: "", icon: "size-14 px-0", "icon-sm": "size-14 px-0" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
