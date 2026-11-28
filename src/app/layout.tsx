import type { Metadata } from "next";
import { Caveat } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const bookFallbackFont = Caveat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-book-fallback",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Reverie · Aarush's slam book",
  description: "Aarush's personal doodle slam book. Open the cover, write a memory, tape in a photo, and seal your page.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("reverie-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){}})();`;

function adobeFontsKitUrl() {
  const raw = (process.env.NEXT_PUBLIC_ADOBE_FONTS_KIT_ID || process.env.ADOBE_FONTS_KIT_ID || "").trim();
  if (!/^[a-zA-Z0-9]{4,24}$/.test(raw)) return null;
  return `https://use.typekit.net/${raw}.css`;
}

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const kitUrl = adobeFontsKitUrl();

  return (
    <html lang="en" className={bookFallbackFont.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {kitUrl ? <link rel="stylesheet" href={kitUrl} /> : null}
      </head>
      <body>{children}</body>
    </html>
  );
}
