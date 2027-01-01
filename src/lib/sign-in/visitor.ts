import { createHmac } from "node:crypto";
import { isIPv6 } from "node:net";

// The last address is the one our own host added. Earlier ones can be made up by the visitor.
export function visitorAddress(forwardedFor: string | null): string {
  const address = forwardedFor?.split(",").at(-1)?.trim().toLowerCase().replace(/^::ffff:(?=[\d.]+$)/, "") || "unknown";
  return isIPv6(address) ? homeNetwork(address) : address;
}

// One home gets a whole block of IPv6 addresses, so only the first half tells visitors apart.
function homeNetwork(address: string) {
  const [start, end] = address.split("::").map((part) => part.split(":").filter(Boolean));
  const parts = end ? [...start, ...Array(Math.max(0, 8 - start.length - end.length)).fill("0"), ...end] : start;
  return parts.slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(":");
}

export function scramble(text: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Missing environment variable SESSION_SECRET. See .env.example.");
  return createHmac("sha256", secret).update(`sign-in:${text}`).digest("base64url");
}
