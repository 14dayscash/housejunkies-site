import type { Metadata, Viewport } from "next";
import { ProbateApp } from "@/components/probate/ProbateApp";

// Internal probate case suite. Not in the sitemap or nav, and marked noindex.
// Only people on the probate list get any data back (enforced in the database).
export const metadata: Metadata = {
  title: { absolute: "Probate | House Junkies Team" },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function ProbatePage() {
  return <ProbateApp />;
}
