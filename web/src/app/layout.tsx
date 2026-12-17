import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "KisanSaar · किसानसार: farm answers in every Indian language",
  description:
    "Ask a farming question in any Indian language and get the advice most Kisan Call Centre experts gave, in your language. Built on Param 2 Embedding by BharatGen.",
  openGraph: {
    title: "KisanSaar · किसानसार",
    description: "India's farmer helpline, searchable in every language. Built on Param 2 Embedding.",
    type: "website",
  },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2f5e35" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
