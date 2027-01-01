import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "control-height focus-outline inline-flex shrink-0 cursor-pointer items-center justify-center gap-[0.5em] rounded-md border border-transparent text-base font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[1em] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border-input bg-background shadow-xs hover:bg-accent",
        ghost: "hover:bg-accent",
        butter: "bg-butter text-butter-foreground hover:bg-butter/90",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
      },
      size: {
        default: "px-[1em]",
        icon: "w-[max(2.5em,48px)]",
      },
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
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export { Button, buttonVariants };
