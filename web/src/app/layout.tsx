import type { Metadata, Viewport } from "next";
import "./globals.css";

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
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
