// First-touch lead attribution (SEO audit Task 9, Dec 2026). On a visitor's first
// page view we save the page they landed on, the site that sent them, and any
// utm_source / utm_medium / utm_campaign tags. The lead and contact forms send
// these along so each lead shows where it came from. Browser storage can be
// blocked, so every read and write is wrapped and the forms work without it.

export type Attribution = {
  landing_page: string | null;
  referrer: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
};

const KEY = "hj_attribution";

function fromCurrentPage(): Attribution {
  const url = new URL(window.location.href);
  const ref = document.referrer;
  let referrer: string | null = null;
  try {
    if (ref && new URL(ref).host !== url.host) referrer = ref.slice(0, 500);
  } catch {
    referrer = null;
  }
  const p = url.searchParams;
  return {
    landing_page: (url.pathname + url.search).slice(0, 500),
    referrer,
    utm_source: p.get("utm_source")?.slice(0, 200) ?? null,
    utm_medium: p.get("utm_medium")?.slice(0, 200) ?? null,
    utm_campaign: p.get("utm_campaign")?.slice(0, 200) ?? null,
  };
}

// Call once per page load: keeps the first touch, never overwrites it.
export function captureAttribution() {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(KEY)) return;
    window.localStorage.setItem(KEY, JSON.stringify(fromCurrentPage()));
  } catch {
    // storage blocked; getAttribution falls back to the current page
  }
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") {
    return { landing_page: null, referrer: null, utm_source: null, utm_medium: null, utm_campaign: null };
  }
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as Attribution;
  } catch {
    // fall through
  }
  return fromCurrentPage();
}
