import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const possessive = (name: string) => (name.endsWith("s") ? `${name}’` : `${name}’s`);

/** "Nana’s Lemon Bars", or only the title when it already says whose it is. */
export function whoseTitle(title: string, owner?: string | null) {
  const named = owner && title.replaceAll("'", "’").toLowerCase().startsWith(possessive(owner).toLowerCase());
  return owner && !named ? `${possessive(owner)} ${title}` : title;
}
