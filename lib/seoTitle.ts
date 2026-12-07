import type { Metadata } from "next";

// Page title helper (SEO audit Task 7, Dec 2026). The root layout appends
// " | House Junkies", so a title that already names the brand, or that would
// run past 60 characters with it, is sent as an absolute title instead.
const BRAND = " | House Junkies";
export const TITLE_MAX = 60;

export function pageTitle(title: string): Metadata["title"] {
  if (/house junkies/i.test(title)) return { absolute: title };
  if (title.length + BRAND.length > TITLE_MAX) return { absolute: title };
  return title;
}

// "We Buy Houses in X, CA | Cash Offer in 24 Hours", trimmed for long names.
export function weBuyTitle(place: string): Metadata["title"] {
  const full = `We Buy Houses in ${place}, CA | Cash Offer in 24 Hours`;
  if (full.length <= TITLE_MAX) return { absolute: full };
  const short = `We Buy Houses in ${place}, CA | Cash Offer`;
  return { absolute: short.length <= TITLE_MAX ? short : `We Buy Houses in ${place}, CA` };
}
