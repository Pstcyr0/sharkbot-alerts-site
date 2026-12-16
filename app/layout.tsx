import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SharkBot Alerts",
  description: "Live scalp signal alerts for BTC, ETH and SOL on Kalshi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
