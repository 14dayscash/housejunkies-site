// Measures shared text between the 90 city + situation pages. Not shipped.
// Reads the built HTML (.next/server/app/we-buy-houses/<city>/<situation>.html),
// strips tags, and splits the page body into 5-word shingles. For each page,
// "shared" = the share of its shingles that also appear on the single most
// similar other combo page. Two views:
//   body: everything inside <main> (includes the sitewide review slider and
//         cash-vs-listing block that every page on the site carries)
//   core: only the city + situation part (hero through the FAQ)
//   content: core without the sidebar offer form (the same form every page on
//            the site carries, like the menu and footer)
// Usage: build with the mocks from CLAUDE.md, then node scripts/combo-overlap.mjs
import { readFileSync, readdirSync, statSync } from "fs";

const dir = ".next/server/app/we-buy-houses";
const N = 5;

function text(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9$%. ]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}
function shingles(words) {
  const s = new Set();
  for (let i = 0; i + N <= words.length; i++) s.add(words.slice(i, i + N).join(" "));
  return s;
}

const pages = [];
for (const city of readdirSync(dir)) {
  if (city.startsWith("[") || !statSync(`${dir}/${city}`).isDirectory()) continue;
  for (const f of readdirSync(`${dir}/${city}`)) {
    if (!f.endsWith(".html")) continue;
    const html = readFileSync(`${dir}/${city}/${f}`, "utf8");
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? html;
    // core = from the top of main through the FAQ section, before "Other Situations".
    const cut = main.search(/Other Situations We Buy In/);
    const core = cut > 0 ? main.slice(0, cut) : main;
    const content = core
      .replace(/<div class="lg:sticky lg:top-24">[\s\S]*?<\/form><\/div><\/div>/, " ")
      .replace(/<form[\s\S]*?<\/form>/g, " ");
    pages.push({
      url: `/we-buy-houses/${city}/${f.replace(".html", "")}`,
      body: shingles(text(main)),
      core: shingles(text(core)),
      content: shingles(text(content)),
    });
  }
}

function report(key) {
  const rows = pages.map((p) => {
    let best = 0, with_ = "";
    for (const q of pages) {
      if (q === p) continue;
      let hit = 0;
      for (const s of p[key]) if (q[key].has(s)) hit++;
      const r = hit / Math.max(1, p[key].size);
      if (r > best) [best, with_] = [r, q.url];
    }
    return { url: p.url, shared: best, with: with_, size: p[key].size };
  });
  const avg = rows.reduce((t, r) => t + r.shared, 0) / rows.length;
  rows.sort((a, b) => b.shared - a.shared);
  console.log(`\n[${key}] pages: ${rows.length}  average shared: ${(avg * 100).toFixed(1)}%`);
  console.log("Worst 10:");
  for (const r of rows.slice(0, 10)) console.log(`  ${(r.shared * 100).toFixed(1)}%  ${r.url}  (most like ${r.with})`);
  return avg;
}
report("body");
report("core");
report("content");
