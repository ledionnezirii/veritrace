import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// Archivo: an industrial grotesque with a width axis. Expanded widths set the passport plates
// and headings, like the stamped lettering on a battery's rating plate.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });
// Plex Mono only for identifiers and fingerprints, where every character must be distinct.
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: "VERITRACE EV: Verifiable battery passports",
  description: "Digital Battery Passports anchored with the Compellio Registry.",
};

export const viewport: Viewport = { themeColor: "#1c2228", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${plexMono.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
