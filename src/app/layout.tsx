import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Outfit } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/shared/Toast";
import { TopBar } from "@/components/layout/TopBar";
import { AuthProvider } from "@/features/auth/AuthContext";
import { AuthGate } from "@/features/auth/AuthGate";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Field Guide — Pokémon & D&D Companion",
  description:
    "A tabletop companion for your Pokémon + D&D trainer and party: HP, PP, XP, attacks, status conditions, and type matchups — backed up privately to your Google account.",
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F5F1E8",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${outfit.variable} ${plexMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <ToastProvider>
          <AuthProvider>
            <AuthGate>
              <TopBar />
              <main>{children}</main>
            </AuthGate>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
