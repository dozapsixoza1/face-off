import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "FACE-OFF — Standoff 2 Competitive", description: "Competitive matchmaking for Standoff 2" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, viewportFit: "cover", themeColor: "#090b10" };
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) {
  return <html lang="ru"><body>{children}</body></html>;
}
