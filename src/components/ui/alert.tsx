import { cn } from "@/lib/utils";

/** A message: a dark outline, a plain title, and what to do next. */
export function Alert({ kind = "info", title, className, children }: { kind?: "info" | "success" | "warning" | "error"; title: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cn("flex w-full flex-col gap-2 rounded-[24px] border-3 border-foreground p-[18px]", className)}>
      <p className="text-xl font-bold">{title}</p>
      {children}
    </div>
  );
}
