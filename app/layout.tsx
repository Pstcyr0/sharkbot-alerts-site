import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.SITE_URL || "https://sharkbotalerts.com";
const title = "SharkBot Alerts";
const description = "Live scalp signal alerts for BTC, ETH and SOL on Kalshi.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: title,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
