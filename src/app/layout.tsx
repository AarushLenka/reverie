import type { Metadata } from "next";
import { Covered_By_Your_Grace } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const coveredByYourGrace = Covered_By_Your_Grace({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-covered-by-your-grace",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Reverie · Aarush's slam book",
  description: "Aarush's personal doodle slam book. Open the cover, write a memory, tape in a photo, and seal your page.",
  icons: { icon: [{ url: "/Vector.svg", type: "image/svg+xml" }] },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("reverie-theme");if(t!=="dark"&&t!=="light"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={coveredByYourGrace.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
