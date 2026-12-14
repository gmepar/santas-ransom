import type { Metadata } from "next";
import { IBM_Plex_Mono, Silkscreen } from "next/font/google";
import { PixelSnow } from "@/components/PixelSnow";
import "./globals.css";

const silkscreen = Silkscreen({
  subsets: ["latin"],
  variable: "--font-pixel",
  weight: ["400", "700"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Santa's Ransom",
  description:
    "Bet SOL and a secret on a deadline. Text photo proof before zero, or Santa wires your stake and a diss track to your friend.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${silkscreen.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0F1A17] text-[#FAF5E8] font-mono selection:bg-[#D9383A] selection:text-[#FAF5E8]">
        <PixelSnow />
        {children}
      </body>
    </html>
  );
}
