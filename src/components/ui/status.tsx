import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-[2em] shrink-0 animate-spin rounded-full border-[3px] border-border border-t-primary motion-reduce:animate-none", className)}
    />
  );
}

function Working({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-center gap-[0.9em]">
      <Spinner />
      <span>{children}</span>
    </div>
  );
}

function Progress({ label, percent }: { label: string; percent: number }) {
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  return (
    <div>
      <div className="mb-[0.6em] flex justify-between gap-4">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{value}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-[10px] overflow-hidden rounded-full bg-border"
      >
        <div className="h-full bg-primary" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Empty({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex size-[4em] items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon aria-hidden className="size-[1.75em]" />
      </span>
      <h2 className="mt-[1em] text-lg leading-[1.3] font-semibold">{title}</h2>
      {description && <p className="mt-[0.4em] max-w-[24em] text-muted-foreground">{description}</p>}
      {children && <div className="mt-[1.5em] flex flex-wrap justify-center gap-[0.5em]">{children}</div>}
    </div>
  );
}

export { Empty, Progress, Spinner, Working };
