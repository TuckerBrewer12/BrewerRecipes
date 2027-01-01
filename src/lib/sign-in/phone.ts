export function normalizePhone(input: string): string | null {
  const text = input.trim();
  const digits = text.replace(/\D/g, "");
  if (text.startsWith("+") || digits.startsWith("00")) {
    const abroad = digits.replace(/^00/, "");
    if (abroad.startsWith("1")) return usNumber(abroad.slice(1));
    return /^[2-9]\d{6,14}$/.test(abroad) ? `+${abroad}` : null;
  }
  return usNumber(digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits);
}

function usNumber(digits: string) {
  return /^[2-9]\d{9}$/.test(digits) ? `+1${digits}` : null;
}

export function formatPhone(phone: string): string {
  const us = phone.match(/^\+1(\d{3})(\d{3})(\d{4})$/);
  return us ? `(${us[1]}) ${us[2]}-${us[3]}` : phone;
}
