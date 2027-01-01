export type Line = { id: string; amount: string; name: string; note: string | null; buy: string | null; section?: string | null };

/** Amounts on the left, what they are on the right. */
export function Amounts({ lines, children }: { lines: Line[]; children?: (l: Line) => React.ReactNode }) {
  return (
    <ul className="flex flex-col">
      {lines.map((l, n) => (
        <li key={l.id}>
          {l.section && l.section !== lines[n - 1]?.section && <h3 className="pt-5 pb-1 text-xl font-bold">{l.section}</h3>}
          <div className="flex min-h-15 items-baseline gap-3 border-b py-4 text-lg in-[li:last-child]:border-0">
            {l.amount && <span className="w-[4.4rem] shrink-0 font-bold">{l.amount}</span>}
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span>
                {l.name}
                {children?.(l)}
              </span>
              {(l.note || l.buy) && <span className="text-[1rem] text-muted-foreground">{[l.note, l.buy].filter(Boolean).join(". ")}</span>}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
