/** Any country with its code (+353 87 123 4567), or a plain 10-digit US number. Null if it can't be a phone number. */
export function normalizePhone(input: string): string | null {
  const text = input.trim();
  const digits = text.replace(/\D/g, "");
  if (text.startsWith("+") || digits.startsWith("00")) {
    // People often keep the local 0 after an Irish or British code: +353 (0)87…
    const full = digits.replace(/^00/, "").replace(/^(353|44)0/, "$1");
    if (full.startsWith("1")) return full.length === 11 ? `+${full}` : null;
    return full.length >= 8 && full.length <= 15 ? `+${full}` : null;
  }
  // An Irish mobile as dialed at home: 087 123 4567.
  if (/^08\d{8}$/.test(digits)) return `+353${digits.slice(1)}`;
  if (/^[2-9]\d{9}$/.test(digits)) return `+1${digits}`;
  if (/^1[2-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

export function formatPhone(e164: string): string {
  const us = e164.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  if (us) return `(${us[1]}) ${us[2]}-${us[3]}`;
  const ie = e164.match(/^\+353(\d{2})(\d{3})(\d{4})$/);
  return ie ? `+353 ${ie[1]} ${ie[2]} ${ie[3]}` : e164;
}
