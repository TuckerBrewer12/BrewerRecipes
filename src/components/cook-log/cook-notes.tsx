import { When } from "@/components/when";
import type { CookLog } from "@/lib/models";

/** What people wrote when they made a recipe. */
export function CookNotes({ notes, meId }: { notes: Omit<CookLog, "recipe">[]; meId: string }) {
  if (notes.length === 0) return null;
  return (
    <section className="border-t pt-[1.5em] print:hidden">
      <h2 className="mb-[0.25em] text-lg leading-[1.3] font-semibold">Cook notes</h2>
      <ul>
        {notes.map((n) => (
          <li key={n.id} className="py-[0.5em]">
            <span className="font-medium">{n.member.id === meId ? "You" : n.member.name}</span>{" "}
            <span className="text-muted-foreground">
              · <When at={n.cookedOn} />
            </span>
            <p className="wrap-anywhere whitespace-pre-line">{n.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
