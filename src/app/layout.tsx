import type { Metadata } from "next";
import { Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ThermoMTL — Griffintown / ÉTS Urban Heat Island 3D Explorer",
  description:
    "Interactive 3D Montreal (Griffintown / ÉTS) urban heat island and green infrastructure experience built for UX Design.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${ibmPlexMono.variable}`}>
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="antialiased overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
