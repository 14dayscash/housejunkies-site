"use client";

import { useEffect } from "react";
import { captureAttribution } from "@/lib/attribution";

// Saves the visitor's first landing page, referrer and UTM tags (lib/attribution.ts).
export function AttributionTracker() {
  useEffect(() => {
    captureAttribution();
  }, []);
  return null;
}
