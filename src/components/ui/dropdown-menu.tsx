"use client";

import * as React from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

import { SwitchPicture } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const itemStyles =
  "flex min-h-[48px] w-full cursor-pointer items-center gap-[0.75em] rounded-md px-[0.75em] text-base font-medium outline-none select-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent [&_svg]:size-[1.15em] [&_svg]:shrink-0";

function DropdownMenuContent({
  className,
  sideOffset = 8,
  align = "end",
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        align={align}
        collisionPadding={16}
        className={cn(
          "z-50 w-[16em] max-w-[calc(100vw-32px)] rounded-xl border border-input bg-popover p-1.5 text-base text-popover-foreground shadow-menu",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  destructive = false,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & { destructive?: boolean }) {
  return <DropdownMenuPrimitive.Item className={cn(itemStyles, destructive && "text-destructive", className)} {...props} />;
}

function DropdownMenuSwitch({
  className,
  checked = false,
  children,
  ...props
}: Omit<React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>, "checked"> & { checked?: boolean }) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      checked={checked}
      onSelect={(event) => event.preventDefault()}
      className={cn(itemStyles, "justify-between font-normal", className)}
      {...props}
    >
      {children}
      <SwitchPicture checked={checked} />
    </DropdownMenuPrimitive.CheckboxItem>
  );
}

function DropdownMenuSeparator({ className, ...props }: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return <DropdownMenuPrimitive.Separator className={cn("my-1.5 h-px bg-border", className)} {...props} />;
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSwitch,
  DropdownMenuTrigger,
};
