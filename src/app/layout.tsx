import type { Metadata } from "next";
import type { ReactNode } from "react";
import ThemeSync from "@/components/ui/theme-sync";
import "./globals.css";

export const metadata: Metadata = {
  title: "MomCare — Care, held together",
  description:
    "A private care space for pregnancy, postpartum recovery, infant care, and trusted local support.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ThemeSync />
        {children}
      </body>
    </html>
  );
}
