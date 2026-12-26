import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VITORA — Campus, in motion",
  description: "Discover campus events, reserve passes and find your people with VITORA.",
  applicationName: "VITORA",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "VITORA", statusBarStyle: "black-translucent" }
};

export const viewport: Viewport = {
  themeColor: "#090a0d",
  width: "device-width",
  initialScale: 1
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}