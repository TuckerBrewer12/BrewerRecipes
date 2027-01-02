import { Button } from "@/components/ui/button";
import type { Reading } from "@/lib/models";

export function CheckNote({ reason, readings = [], onPick }: { reason?: string | null; readings?: Reading[]; onPick?: (reading: Reading) => void }) {
  if (!reason) return null;
  return (
    <div className="flex flex-col gap-[0.5em]">
      <p className="text-sm text-warning">
        <span className="font-semibold">Check</span> · {reason}
      </p>
      {onPick && readings.length > 0 && (
        <div className="flex flex-wrap gap-[0.5em]">
          {readings.map((reading, n) => (
            <Button
              key={n}
              type="button"
              variant="outline"
              className="h-auto! min-h-[max(2.5em,48px)] max-w-full py-[0.4em] text-left whitespace-normal"
              onClick={() => onPick(reading)}
            >
              {reading.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
