import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource-variable/fraunces/full.css";
import "./globals.css";

import { wantsLargeText } from "@/lib/large-text-server";

export const metadata: Metadata = {
  title: { default: "Family Recipes", template: "%s · Family Recipes" },
  description: "Brewer family recipes and meals.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-text={(await wantsLargeText()) ? "large" : undefined} className={GeistSans.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
