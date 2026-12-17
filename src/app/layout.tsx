import type { Metadata } from "next";
import localFont from "next/font/local";
import { Abertura } from "./Abertura";
import "./globals.css";
import "./abertura.css";

// Avant Garde na versão livre TeX Gyre Adventor (GUST Font License), em toda a interface.
// A Star Avenue fica só no logo, que entra como SVG. Ver docs/identidade-visual.md.
const adventor = localFont({
  src: [
    { path: "./fonts/texgyreadventor-regular.woff", weight: "400", style: "normal" },
    { path: "./fonts/texgyreadventor-bold.woff", weight: "700", style: "normal" },
  ],
  variable: "--font-adventor",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quest Log",
  description: "Backlog gamificado de filmes, séries, jogos e livros.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${adventor.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Abertura />
        {children}
      </body>
    </html>
  );
}
