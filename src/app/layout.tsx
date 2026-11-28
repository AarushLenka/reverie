import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const viktorieFont = localFont({
  src: "./fonts/viktorie.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-viktorie",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Reverie · Aarush's slam book",
  description: "Aarush's personal doodle slam book. Open the cover, write a memory, tape in a photo, and seal your page.",
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("reverie-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={viktorieFont.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
