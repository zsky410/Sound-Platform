import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThirdwebProvider } from "thirdweb/react";
import { chain, client } from "@/lib/thirdweb";
import { AppShell } from "@/components/AppShell";
import { PlayerProvider } from "@/contexts/PlayerContext";
import { FavouriteProvider } from "@/contexts/FavouriteContext";
import { SearchProvider } from "@/contexts/SearchContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { SuppressWarnings } from "@/components/SuppressWarnings";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sound Platform",
  description: "Decentralized music platform on Sepolia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-slate-950 text-slate-50`}
        suppressHydrationWarning
      >
        <ThirdwebProvider client={client} activeChain={chain}>
          <SuppressWarnings />
          <PlayerProvider>
            <FavouriteProvider>
              <SearchProvider>
                <ToastProvider>
                  <AppShell>{children}</AppShell>
                </ToastProvider>
              </SearchProvider>
            </FavouriteProvider>
          </PlayerProvider>
        </ThirdwebProvider>
      </body>
    </html>
  );
}

