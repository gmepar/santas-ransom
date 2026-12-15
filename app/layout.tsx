import type { Metadata } from "next";
import { JetBrains_Mono, Silkscreen } from "next/font/google";
import { PixelSnow } from "@/components/PixelSnow";
import "./globals.css";

const silkscreen = Silkscreen({
  subsets: ["latin"],
  variable: "--font-pixel",
  weight: ["400", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Santa's Ransom | Keep Your Promise, or Santa Leaks Your Secret",
  description:
    "High-stakes accountability for daily deadlines and New Year's resolutions over real iMessage. Text photo proof before zero, or get a public dossier and custom AI diss track.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${silkscreen.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full bg-[#0a0f1e] font-mono text-[14px] leading-relaxed text-[#f8fafc] selection:bg-[#fbbf24] selection:text-[#0a0f1e]">
        <PixelSnow />
        {children}
      </body>
    </html>
  );
}
