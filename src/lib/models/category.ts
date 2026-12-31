export const CATEGORIES = [
  "Breakfast",
  "Main",
  "Side",
  "Soup",
  "Salad",
  "Dessert",
  "Bread",
  "Drink",
  "Holiday",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];
