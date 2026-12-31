import type { Metadata, Viewport } from "next";
import "@fontsource-variable/bitter/wght.css";
import "./globals.css";

import { getCurrentMember } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Family Recipes", template: "%s · Family Recipes" },
  description: "Brewer family recipes and meals.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#dfe8e2",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const member = await getCurrentMember();
  return (
    <html lang="en" data-text={member?.large_text ? "large" : undefined} className="h-full">
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
