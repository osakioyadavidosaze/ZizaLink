import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ziza Link — Your links, one beautiful home",
  description: "A link-in-bio, smart shortener, and digital contact card in the Ziza Ecosystem.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
