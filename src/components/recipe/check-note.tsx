export function CheckNote({ reason }: { reason?: string | null }) {
  if (!reason) return null;
  return (
    <p className="text-sm text-warning">
      <span className="font-semibold">Check</span> · {reason}
    </p>
  );
}
