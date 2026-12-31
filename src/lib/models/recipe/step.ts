export type Step = {
  id: string;
  section: string | null;
  text: string;
  ingredientIds: string[];
  stepIds: string[];
};
