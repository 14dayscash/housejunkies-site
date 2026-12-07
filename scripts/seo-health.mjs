// SEO health check over the built site (.next/server/app/*.html). Not shipped.
// Usage: npx next build (with mocks) && node scripts/seo-health.mjs
import { readFileSync, readdirSync, statSync } from "fs";
import { join } from "path";

const root = ".next/server/app";
const pages = new Map(); // url -> html
function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (f.endsWith(".html")) {
      let url = "/" + p.slice(root.length + 1).replace(/\.html$/, "");
      if (url === "/index") url = "/";
      pages.set(url, readFileSync(p, "utf8"));
    }
  }
}
walk(root);

const sitemap = readFileSync(join(root, "sitemap.xml.body"), "utf8");
const inSitemap = new Set([...sitemap.matchAll(/<loc>https:\/\/housejunkiesinc\.org([^<]*)<\/loc>/g)].map((m) => m[1] || "/"));

const inbound = new Map();
for (const [url, html] of pages) {
  const targets = new Set([...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1].replace(/\/$/, "") || "/"));
  for (const t of targets) if (t !== url) inbound.set(t, (inbound.get(t) ?? 0) + 1);
}

function check(url) {
  const html = pages.get(url);
  if (!html) return { url, ok: false, problem: "NOT BUILT (would 404)" };
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1] ?? "";
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  const selfCanon = canon === `https://housejunkiesinc.org${url === "/" ? "" : url}` || canon === `https://housejunkiesinc.org${url}`;
  return { url, selfCanon, canon, noindex, sitemap: inSitemap.has(url), inbound: inbound.get(url) ?? 0 };
}

const combos = [...pages.keys()].filter((u) => /^\/we-buy-houses\/[^/]+\/[^/]+$/.test(u)).sort();
const named = ["/we-buy-houses/selma", "/we-buy-houses/wasco", "/we-buy-houses"].map(check);
const comboRows = combos.map(check);
const bad = [...named, ...comboRows].filter((r) => !r.selfCanon || r.noindex || !r.sitemap || !r.inbound);

console.log("Named pages:");
for (const r of named) console.log(`  ${r.url}  canonical:${r.selfCanon ? "self" : r.canon}  noindex:${r.noindex}  sitemap:${r.sitemap}  inbound:${r.inbound}`);
console.log(`\nCombo pages built: ${combos.length}`);
const counts = comboRows.map((r) => r.inbound).sort((a, b) => a - b);
console.log(`Inbound internal links per combo page: min ${counts[0]}, median ${counts[Math.floor(counts.length / 2)]}, max ${counts.at(-1)}`);
console.log("Fewest inbound links:");
for (const r of [...comboRows].sort((a, b) => a.inbound - b.inbound).slice(0, 10)) console.log(`  ${r.inbound}  ${r.url}`);
console.log(`\nProblems: ${bad.length}`);
for (const r of bad) console.log("  ", JSON.stringify(r));
if (process.argv.includes("--csv")) for (const r of comboRows) console.log(`${r.url},${r.inbound}`);
