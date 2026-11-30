import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CivicProvider } from "@/lib/store";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Civic AI — Clean Streets, Air Quality & Municipal Action",
  description:
    "Snap a photo or speak live to report water leaks, blocked drainage, dirty water, waste dumps, open burning, or potholes. Civic AI fills the report automatically, routes it to your ward municipality, and helps officers resolve it faster with Civic AI Sarthi.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#F6F5F0",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <CivicProvider>
          <AppShell>{children}</AppShell>
        </CivicProvider>
      </body>
    </html>
  );
}
