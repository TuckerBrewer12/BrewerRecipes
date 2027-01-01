import type { Category } from "@/lib/models";
import { findTimers } from "./timers";

export const TASTES = ["Sweet", "Salty", "Spicy"] as const;
export type Taste = (typeof TASTES)[number];

/** What people look for first. Dinner covers more than one of the app's own kinds. */
export const MEALS: Record<string, Category[]> = {
  Breakfast: ["Breakfast"],
  Dinner: ["Main", "Soup", "Side", "Salad"],
  Dessert: ["Dessert"],
  Bread: ["Bread"],
  Drink: ["Drink"],
  Holiday: ["Holiday"],
};

/** How much a recipe makes: a number of people, or something else like "12 biscuits". */
export function makesWhat(makes: string | null): { people: number | null; text: string | null } {
  const text = makes?.trim() || null;
  const n = Number(text?.match(/\d+/)?.[0]);
  const people = text && n > 0 && n <= 100 && (/serv|feed|people|person|portion/i.test(text) || /^\d+(\s*(-|–|to)\s*\d+)?$/.test(text));
  return { people: people ? n : null, text };
}

const minutes = (text: string | null) => {
  if (!text) return 0;
  const [first, second] = findTimers(text);
  // "1 hour 15 minutes" is one time in two parts. "30 minutes, then 10 minutes" is not worth guessing at.
  return ((first?.seconds ?? 0) + (first && first.seconds >= 3600 && second && second.seconds < 3600 ? second.seconds : 0)) / 60;
};
export const totalMinutes = (prep: string | null, cook: string | null) => Math.round(minutes(prep) + minutes(cook)) || null;

export function timeText(mins: number | null): string | null {
  if (!mins) return null;
  if (mins < 60) return `${mins} ${mins === 1 ? "minute" : "minutes"}`;
  const h = Math.floor(mins / 60);
  return [`${h} ${h === 1 ? "hour" : "hours"}`, mins % 60 ? `${mins % 60} minutes` : ""].filter(Boolean).join(" ");
}

export const tastesOf = (tags: string[]): Taste[] => TASTES.filter((t) => tags.some((x) => x.toLowerCase() === t.toLowerCase()));

/** "Spicy and salty" */
export const sentence = (words: string[]) => {
  const s = words.join(" and ").toLowerCase();
  return s && s[0].toUpperCase() + s.slice(1);
};
