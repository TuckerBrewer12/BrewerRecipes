"use client";

import { useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

/** The recipe on the front, the original handwritten card on the back. */
export function FlipCard({ title, owner, images, children }: { title: string; owner: string | null; images: { path: string; url: string }[]; children: React.ReactNode }) {
  const [back, setBack] = useState(false);
  return (
    <div>
      {images.length > 0 && (
        <div className="mb-3 flex justify-end print:hidden">
          <Button type="button" size="lg" aria-pressed={back} onClick={() => setBack((b) => !b)}>
            <RefreshCwIcon />
            {back ? "Show the recipe" : owner ? `Flip to ${owner}’s card` : "Flip to the original card"}
          </Button>
        </div>
      )}
      {/* Stays mounted so ticked ingredients and the chosen scale survive a flip. */}
      <div hidden={back} className="recipe-card">
        {children}
      </div>
      {back && (
        <div className="recipe-card bg-[#f6ecd2]! p-3! sm:p-5!">
          {images.map((img, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={img.path} src={img.url} alt={`Original card for ${title}${images.length > 1 ? `, page ${i + 1}` : ""}`} className="mb-3 w-full rounded-md last:mb-0" />
          ))}
        </div>
      )}
    </div>
  );
}
