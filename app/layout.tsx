import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource-variable/newsreader/standard.css";
import "./globals.css";

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f7f6f1",
};

export const metadata: Metadata = {
  title: "FRAME — From first idea to final release",
  description: "Generate YouTube copy, prepare your film and music releases, and keep your studio’s work in one place.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
