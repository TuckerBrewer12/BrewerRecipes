"use client";

import { useState } from "react";
import { ImageIcon, PlusIcon } from "lucide-react";

import { IngredientRow } from "@/components/recipe/ingredient-row";
import { OriginalCard } from "@/components/recipe/original-card";
import { PersonSelect } from "@/components/recipe/person-select";
import { StepRow } from "@/components/recipe/step-row";
import { Button } from "@/components/ui/button";
import { DashedButton } from "@/components/ui/dashed-button";
import { DropBox } from "@/components/ui/photo-drop";
import { PhotoGrid, PhotoViewer } from "@/components/ui/photos";
import type { IngredientDraft, StepDraft } from "@/lib/models";

const card = (side: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e4e4e7"/><rect x="30" y="40" width="340" height="220" rx="6" fill="#fff"/><path d="M50 90h300M50 125h300M50 160h300M50 195h300M50 230h300" stroke="#a1a1aa"/><text x="50" y="80" font-family="sans-serif" font-size="24" fill="#3f3f46">${side}</text></svg>`,
  )}`;

const SAMPLES = [
  { id: "front", url: card("Card front") },
  { id: "back", url: card("Card back") },
];

export function PhotoPieces() {
  const [photos, setPhotos] = useState(SAMPLES);
  return (
    <div className="grid items-start gap-8 md:grid-cols-2">
      <PhotoViewer urls={SAMPLES.map((p) => p.url)} onAdd={() => setPhotos(SAMPLES)} />
      <div className="flex flex-col gap-8">
        <PhotoGrid photos={photos} onRemove={(id) => setPhotos(photos.filter((p) => p.id !== id))} />
        <DropBox>
          <Button type="button" variant="outline">
            <ImageIcon aria-hidden />
            Choose photos
          </Button>
        </DropBox>
        <OriginalCard title="Espresso Brownies" photos={SAMPLES.map((p) => p.url)} />
      </div>
    </div>
  );
}

export function RecipePieces() {
  const [person, setPerson] = useState("");
  const [ingredients, setIngredients] = useState<IngredientDraft[]>([
    { key: "espresso", quantity: "1", unit: "shot", name: "espresso", note: "", uncertain: "the unit was hard to read", readings: [{ label: "1 cup?", lines: [{ quantity: "1", unit: "cup", name: "espresso", note: "" }] }] },
  ]);
  const [step, setStep] = useState<StepDraft>({ key: "mix", text: "Mix in the espresso.", uses: ["espresso"] });
  return (
    <div className="@container flex flex-col gap-6">
      <PersonSelect label="Whose recipe" people={["Grandma Brewer", "Mom"]} value={person} onChange={setPerson} />
      {ingredients.map((ingredient) => (
        <IngredientRow
          key={ingredient.key}
          ingredient={ingredient}
          number={1}
          onChange={(patch) => setIngredients([{ ...ingredient, ...patch }])}
          onMove={() => {}}
          onRemove={() => {}}
          onPick={({ lines }) => setIngredients([{ ...ingredient, ...lines[0], uncertain: null }])}
        />
      ))}
      <StepRow step={step} number={1} ingredients={ingredients} earlier={[]} onChange={(patch) => setStep({ ...step, ...patch })} onRemove={() => {}} />
      <DashedButton className="self-start">
        <PlusIcon aria-hidden />
        Add
      </DashedButton>
    </div>
  );
}
