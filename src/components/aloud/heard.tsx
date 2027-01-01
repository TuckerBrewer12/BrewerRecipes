import { cn } from "@/lib/utils";

export function Heard({ title = "What we heard", text, className }: { title?: string; text: string; className?: string }) {
  return (
    <section data-heard aria-label={title} tabIndex={0} className={cn("focus-outline max-h-[16em] w-full min-w-0 overflow-y-auto rounded-xl bg-muted p-[1em] text-left lg:max-h-[70vh]", className)}>
      <span className="font-medium">{title}:</span> {text}
    </section>
  );
}
