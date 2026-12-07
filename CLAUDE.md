# CLAUDE.md: housejunkiesinc.org

Read this whole file before touching anything. It is the shared memory for every
Claude session that works on this site. When you finish a meaningful change,
update the "Recent decisions" and "Open items" sections at the bottom so the
next session knows.

Read `claude/SITE_PROFILE.md` (in the project) for the look, voice and SEO
guardrails every page follows since the Nov 2026 revamp.

---

## 1. What this is

- **Business:** House Junkies Inc., a cash home buyer in Visalia, CA. Part of
  **Ulloa Investment Group**, which also owns **House Junkies Construction**
  (licensed GC, CA LIC#1077593) and **Legacy Real Estate** (brokerage, DRE #02165291).
- **People:**
  - **Abel Ulloa**: Owner/CEO. Always "Owner/CEO" or "Owner and CEO", never "President".
    Realtor Lic #01957925. Instagram: instagram.com/abelardoulloarealtor
  - **Dominic McClelland**: Operations Manager, COO of House Junkies Construction.
    He is the person you are working with. He edits through GitHub too.
  - **Jenny Madrid**: Broker of Legacy Real Estate, DRE #01882650.
  - **Omar Ayon**: House Junkies Construction.
- **Office:** 801 W Main Street, Visalia, CA 93291. Phone (559) 368-8956.
- **Audience:** Central Valley homeowners who need to sell (probate, foreclosure,
  inherited, tenants, damage, code violations, as-is). Secondary: buyers of our
  properties (`/buy`), agents and partners (`/partner`), construction clients.
- **Sister site:** dominicmcclelland.com (Dominic's personal blog and lead farm,
  separate repo). Its posts are summarized in `lib/blogPosts.ts`.

## 2. Stack and deploy

- Next.js 14 App Router + TypeScript + Tailwind, Supabase (leads, contact_messages,
  partner_inquiries, projects), Web3Forms for lead emails, Vercel hosting.
- Repo: github.com/14dayscash/housejunkies-site. **A push to `main` is a production
  deploy.** There is no staging. Vercel keeps the old site live if a build fails.
- Before pushing: `git pull --rebase` first (Dominic and other sessions also push),
  then `npx tsc --noEmit`. **Do NOT run `next build` or take screenshots to check
  changes (Dominic, 2026-11-06): he checks the live site himself.** Push after the
  type check passes, and only build or screenshot if something can't be judged any
  other way (and say why first).
- Full build in a sandbox: Google Fonts and Supabase are unreachable, so mock them:
  `NEXT_FONT_GOOGLE_MOCKED_RESPONSES=<mock.js> NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co NEXT_PUBLIC_SUPABASE_ANON_KEY=x SUPABASE_SERVICE_ROLE_KEY=x npx next build`
  where mock.js exports a Proxy returning a dummy `@font-face` CSS string.
- Never store or repeat GitHub tokens. Never commit `.env.local`.

## 3. Where content lives (single sources of truth)

No CMS. Content is TypeScript data. Edit the data file, not the page.

| File | What it holds |
|---|---|
| `lib/site.ts` | Every company fact: name, phone, address, licenses, stats (350+ homes, 7+ years, SFR #1), people bios. Pages must read from here, never hardcode. |
| `lib/cities.ts` | 63 city pages (`/we-buy-houses/[city]`). `featured` = top 12. Visalia has `longContent`. |
| `lib/cityFacts.ts` | Sourced Census data for all 63 cities (2020 count, July 2025 estimate, home value, owner rate, rent, income, household size, education, area) plus "about" history lines and incorporation dates. Rendered by `components/CityFactsSection.tsx` on every city page. Small towns QuickFacts does not cover only have the 2020 count, area, elevation and history. Add facts here, with a source. |
| `lib/counties.ts` | 10 county hub pages (`/counties/[county]`). |
| `lib/situations.ts` | 13 situation guides (`/sell-your-house/[situation]`). Optional `details`, `keySteps`, `faqs`, `localSection` (sourced Visalia/Tulare County detail). |
| `lib/combos.ts` + `lib/localFacts.ts` | 90 city + situation pages (`/we-buy-houses/[city]/[situation]`): 15 cities x 6 situations. `localFacts.ts` holds sourced county court/recorder/code agency facts and each city's code enforcement office. Add facts there, not in templates. |
| `lib/properties.ts` | Real purchases (16 so far) powering `/projects`, `/projects/[slug]`, `/buy` listings, city-page purchase cards, home strip. Photos in `public/images/properties/<slug>.jpg` and `<slug>-sm.jpg`. |
| `lib/houseJunkiesPosts.ts` | House Junkies blog posts (`/blog/[slug]`). Body lines: `## ` = H2, `### ` = H3, `![caption](/images/...)` = image (property photos auto-link to their page). Optional `heroImage` (also the link-preview image), `summary` (3 bullets), `links`. Newest first. |
| `lib/blogPosts.ts` | Summaries of dominicmcclelland.com posts, shown below House Junkies posts on `/blog`. |
| `lib/reviews.ts` | Real Google reviews (hand-maintained, word for word). Used by `/reviews` and the Visalia page. |
| `lib/teamProfiles.ts` | Team pages, Person schema `sameAs`. |
| `lib/buyPages.ts` | Buyer-side pages (`/buy/investment-property`, `/commercial-buildings`, `/vacant-land`). |
| `lib/partnerTiers.ts` | Partner and referral program tiers. |

Useful components: `RichText` (renders `[text](/path)` links inside data strings),
`Linkify` (auto-links company and people names), `JsonLd` (Organization/LocalBusiness
sitewide, Person, FAQ, Breadcrumb), `LeadForm`, `ContactForm`, `HeroOfferForm`,
`AddressInput`, `BuyerInquiryForm`, `PropertyCard`, `ListingBroker`.

## 4. Standing rules from Dominic (do not break these)

**Writing**
- **No em dashes anywhere** (site copy, commits, chat). Use a hyphen or rewrite.
- **Plain words for Central Valley homeowners.** "Simple" means no big words.
  It does NOT mean shorter or dumbed down. Keep full detail, full sentences, the
  LLC names, the timelines. Never cut content to "simplify". A past session did
  this and it was reverted.
- Write for sellers, not for Dominic. No insider jargon ("combined", "breakdown",
  "transaction volume" in seller-facing labels, "acquired"). Stat labels short and
  plain: "What We Paid", "Houses", "Cities".
- Use "MY" in seller CTAs ("Get My Cash Offer").

**Truth**
- **Nothing fake.** No invented reviews, testimonials, case studies, local facts,
  phone numbers, or departments. Every local fact needs a real source (official
  city/county site or named news source). If you cannot source it, write general
  true wording instead.
- **Funding wording (Dominic, 2026-11-06, replaces the 2026-10-16 rule):** OK to say
  "Ulloa Investment Group funds every deal in-house. No banks, no hard money
  companies, no outside investors." and "we close / acquire with our own capital".
  Never use "with in-house funding".
- **350+ homes over 7+ years is the headline claim. Never undercut it.** Recent
  purchases (30+ in the last 6 months, 16 shown on /projects) are framed as a snapshot
  on top of 350+, never as the total.
- SFR Analytics: #1 investor in Visalia by volume. In new copy do not quote the old
  $16.0M / 110 deals numbers (they have gone up). BBB Accredited, A+ (no date needed).
- Close: 14 days standard, as quick as 7 but rare. Written offer within 24 hours.
- **Blog posts:** read `claude/BLOG_BRAIN.md` (voice, structure, facts, what is
  already covered) and `claude/BLOG_GAP_LIST.md` before drafting. New posts go on
  housejunkiesinc.org, written as "we", author Dominic McClelland linked to
  /team/dominic-mcclelland.
- Estimated values on property pages are labeled as automated estimates, not
  appraisals. They stay. The paid-vs-estimate chart was removed on purpose.

**Process**
- **No blog post goes live without Dominic's explicit "post" or "push".** Draft
  first (plain .txt), show it, then publish.
- Do not change things he did not ask for. When asked for "only X", change only X.
- Add to pages, do not strip or rewrite existing content unless asked.
- Never overwrite his GitHub edits: always pull before pushing.
- He prefers concrete options over open questions, one question at a time when
  walking through open items, and short, direct replies.

**Design**
- Brand: black, white, `brand-yellow` / `brand-yellow-dark`. Dark hero, light body.
- Mobile first. Hamburger menu shows up to 1024px (`lg`). Mobile menu: yellow
  "EXPLORE" label, 4-column link grid, compact city and situation pills.
- Purchase price is the big number on every property card and page, labeled
  "Purchased For" directly above it. List, sold, or rent price is a smaller line under it.
- For-sale listings show the Legacy Real Estate logo + DRE #02165291 and Jenny
  Madrid's photo + DRE #01882650 (`ListingBroker`).
- Construction page (`/construction`) is linked only from the footer, About and
  Team pages (and search), not the main nav.
- Reviews page restyled on request 2026-11-08; otherwise leave its layout alone.

## 5. SEO approach

**STRATEGY (set by Dominic, 2026-10-16, overrides any cautious wording below):
WE ARE TRYING TO TAKE OVER, one street and one site at a time.**
- If a competitor ranks with a page type, we build that page type too, and we build
  more of it. Home Helpers Group has 245 city + situation pages, city + zip pages and
  several versions of each city page ("we buy houses", "sell my house fast", and so
  on). We match that volume and beat it. Do NOT hold back a page type because Google
  guidance or a past Claude note said it might look risky. Dominic has decided.
- Cover every way a seller searches. If sellers search four different ways, we have
  four pages. Specific long-tail searches beat head terms. His example: an attorney
  wins more by writing "punishment for 4 grams of cocaine possession in Visalia" than
  by chasing "criminal defense attorney Visalia". For us that means pages and posts
  like "sell inherited house in Tulare with no probate attorney", not just "we buy
  houses Tulare".
- Page types that are now on the table: city + situation (all 63 cities, not just 15),
  keyword variants per city, ZIP code and neighborhood pages, street and subdivision
  level pages, question pages, and a big blog push to catch up to Home Helpers.
- Dominic's one guardrail, in his words: more information is good "as long as its not
  duplicate", and never sacrifice the trust, indexing and rankings we already have.
  So every new page must carry its own substance: its own data (Census numbers in
  `lib/cityFacts.ts`, county and city agency facts in `lib/localFacts.ts`, real
  purchases in `lib/properties.ts`), its own FAQs, its own local detail. Never ship
  the same body text with a city or keyword swapped in. Claude's one recorded note
  (do not repeat it as a lecture): near-identical pages are what Google folds into
  each other, and the 11 "Duplicate without user-selected canonical" pages in Search
  Console on 2026-10-16 were exactly that. Unique data per page is how we get the
  volume without that outcome.
- Roll pages out in waves and watch Search Console (Page indexing report) between
  waves. If a wave sits in "Discovered, currently not indexed" or "Duplicate", add
  unique content to those pages before the next wave.
- Every page still needs a self-canonical, a place in the sitemap, and internal links
  in and out.

- Based on Google Search Essentials and helpful-content guidance, structured data
  docs, and Dominic's Search Console data. No tricks.
- Titles: situation or keyword + city up front, e.g.
  "Code Violations in Visalia? Sell Your House As-Is for Cash". The layout appends
  " | House Junkies", so page titles must NOT include the brand themselves
  (use `title: { absolute: ... }` when the brand should be dropped).
- City pages: keyword H2s ("Cash Home Buyers in {City}", etc.), FAQ questions as
  real H3s with FAQPage schema.
- Combo pages must stay genuinely different per city (local agency facts, city
  facts, real purchases). Thin copy-paste pages are not allowed, but ZIP-code pages
  and multiple keyword versions of a city page ARE allowed now (see STRATEGY above),
  as long as each one has its own data and content.
- Internal links everywhere they help: situation pages link to Visalia and other
  situations; city pages link to their combos; combos link to siblings, nearby
  cities, the city page and the situation guide.
- Star ratings in search results come from the Google Business Profile, not from
  our schema. Meta descriptions no longer contain star text.
- Schema: Organization/LocalBusiness on every page (from `site.ts`), Person on team
  pages (with `sameAs`), FAQPage, BreadcrumbList, ItemList on /projects,
  GeneralContractor on /construction.

## 6. How to do common jobs

- **Add a purchased property:** add one object to `lib/properties.ts`, add
  `<slug>.jpg` (~1100px) and `<slug>-sm.jpg` (640px) to `public/images/properties/`.
  Everything else (projects, detail page, city cards, /buy if For Sale, sitemap)
  updates automatically. Status changes (For Sale to Sold) are edited there too.
- **Add a blog post (since 2026-11-06):** one file per post at `lib/posts/<slug>.ts`
  exporting `post`, registered in `lib/posts/index.ts`. Body formatting (bullets,
  numbered lists, tables, **bold**, *italic*, [links](/path), tap-to-call phone,
  `[[FAQ]]` marker) is documented at the top of `components/BlogBody.tsx`. Put FAQs
  in `faqs` (rendered as H3s + FAQPage schema). Set `authorSlug: "dominic-mcclelland"`.
  Authoring shortcut: write the draft in the .txt format and run
  `brain/md2post.py` (kept in the session, see BLOG_BRAIN.md). Posts sit on a branch
  until Dominic says "post"; only then merge to `main`.
- **Add a local fact:** `lib/localFacts.ts` (county or city), with its source URL.
- **Add city data:** `lib/cityFacts.ts`. QuickFacts is at
  `census.gov/quickfacts/fact/table/<place>citycalifornia/PST045224` (places with
  5,000+ people). Smaller places use their Wikipedia page, which cites the 2020 Census.
- **Add a city page:** `lib/cities.ts` (real Census population and zip codes, a
  real market note, 5 real quick facts). Sitemap, footer and llms.txt update automatically.
- **Change a company fact:** `lib/site.ts` only.

## 7. Competitors (October 2026 snapshot)

- Home Helpers Group (homehelpersgroup.com): about 570 URLs, 245 city + situation
  pages, 214+ blog posts, around 221 reviews, since 2013. Some template errors.
- Matt Buys Houses (fastcashcloser.com): 256 URLs, many near-duplicate city pages.
- Osborne Homes, Central Valley House Buyer, Romine Group (about $5.64M / 30 deals on SFR).
- Our gaps: blog volume, review count, backlinks and listing-site mentions
  (HomeLight, Clever, Real Estate Witch, Visalia Chamber).

## 8. Measurement

- **Current baseline (SEO audit, Nov 7 to Dec 4, 2026, United States only): 32 clicks,
  2,569 impressions.** Always filter Country = United States: 14 of 46 clicks in that
  window came from Ghana at position 1.0, which is noise. Weekly impressions roughly
  doubled the week of Nov 14 (806, 785, 880 vs 240 to 392 before). The homepage carries
  the site (34 of 48 page clicks, #6.2).
- Old baseline (Sept 18 to Oct 13, 2026, all countries): 961 impressions, 25 clicks.
- **Next pulls: Dec 20 and Jan 3, filtered to the US.** Watch: the 12 Task 3 town pages
  (Porterville, Reedley, Kingsburg, Dinuba, Springville, Sanger, Livingston, Chowchilla,
  Lemoore, Corcoran, Merced, Madera), the Visalia and Fresno pages, the code violations
  page (new title), the 90 combo pages (do any show up yet?), the probate blog post, and
  the guide titles changed in Task 7. Judge by impressions trend, not average position.
- Leads: since Dec 7 every lead saves its landing page, referrer and UTM tags (Task 9), so
  the next audit can count sellers per page, not just clicks.

## 9. Recent decisions (newest first, keep this updated)

- 2026-12-07 SEO audit Task 2 (first pass): every combo page now has its own section from
  `lib/comboLocal.ts` (that city's Census numbers chosen per situation, real purchases
  written out, history line) plus 1 to 2 data FAQs. Titles/H1s match searches ("Sell a Fire
  Damaged House in Visalia, CA"), all 60 characters or less with the brand. Each situation
  guide links its Visalia combo with a descriptive anchor. Shared text (scripts/
  combo-overlap.mjs, 5-word shingles vs the most similar sibling): core 73.7% -> 67.2%,
  whole body 81.5% -> 75.9%. The 40% target is not met: the statewide explanation block is
  the shared bulk.
- 2026-12-07: Lead check. A marked test lead sent to the live /api/lead saved to Supabase
  (with landing_page) and was deleted. So the forms work; the 0 leads since Nov 24 means
  no website form leads came in, not a broken form. 6 Visalia combo pages got hand-written
  paragraphs (`handWritten` in lib/comboLocal.ts).
- 2026-12-07 (Dominic: "Option A", "Push all blog posts"): homepage title is now "Sell Your
  House Fast for Cash in Visalia, CA" (layout adds the brand); old title in app/page.tsx.
  Live: code violations, water damage and mold, hoarder house, probate timeline, probate cost
  (all dated Dec 7), plus the 2 new FAQs and guide links on the "sell before probate" post.
- 2026-12-07 SEO audit Task 9: every lead and contact message now saves the visitor's first
  landing page, outside referrer, and utm_source / utm_medium / utm_campaign
  (`lib/attribution.ts`, captured once per browser by `AttributionTracker` in the layout;
  LeadForm and ContactForm send it to the API routes and the Web3Forms email). HeroOfferForm
  hands off to /get-offer, whose LeadForm carries it. DB: `supabase/leads_attribution.sql`
  (nullable columns on leads and contact_messages, applied 2026-12-07). Lead count: the
  current Supabase project (live since 2026-11-24) has 0 leads and 0 contact messages, and
  the old project's data is not reachable, so there are no weekly counts since Sept 18.
- 2026-12-07 SEO audit Task 8: Organization `sameAs` in `lib/site.ts` is exactly the 9 audit
  URLs (BBB, LinkedIn company, YouTube, Instagram, Facebook, Medium, PRLog, F6S, startupa.ge).
  `parentOrganization` (Ulloa Investment Group) carries `sameAs` to its SFR Analytics page.
  Dominic's Person `sameAs`: LinkedIn and dominicmcclelland.com. `companySentence` in
  site.ts (801 W Main St, Ulloa Investment Group, BBB A+, 350+ homes since 2019) is the
  first line under the llms.txt heading and opens the /about hero paragraph.
- 2026-12-07 SEO audit Task 7: homepage hero is one <picture> (`HeroBackground` in
  app/page.tsx) so phones skip the desktop photo; same look. The 13 images with no alt were
  the stock aerial photo behind the Situations grid (alt now describes it). Every title is 60
  characters or less with the brand, and none repeat it: use `pageTitle()` / `weBuyTitle()`
  from `lib/seoTitle.ts` in new metadata. Situation guide titles are now general
  (California, or Visalia only where no Visalia combo exists: vacant, water damage, hoarder)
  so they do not share a title with the Visalia combo pages. Old titles are in the commit.
  Monterey, Carmel, Marina, Seaside, Salinas got their own hero lines (D1: we buy there).
  The homepage title is the same as /we-buy-houses/visalia ("We Buy Houses in Visalia, CA |
  Cash Offer in 24 Hours"); left alone per D2, options given to Dominic.
- 2026-12-07 SEO audit Task 5 (page): /sell-your-house/code-violations retitled to "Sell a
  House With Code Violations in California" (`metaTitleAbsolute`, no brand, 47 characters).
  Old title: "Code Violations in Visalia? Sell Your House As-Is for Cash". 5 question FAQs added
  (can you sell, to a cash buyer, fix before selling in CA, who pays, open case after sale),
  replacing the old "Do I have to fix" FAQ. The blog draft is on `blog-drafts`.
- 2026-12-07 SEO audit Task 4: Visalia page has a "Sell My House for Cash in Visalia" H2 with
  H3s for inherited, water damage, fire damage, vacant, tenants, code violations and as-is, each
  linking its Visalia combo page or guide (`searchSections[].subsections` in `lib/cities.ts`).
  The other three searches were already covered (title "We Buy Houses in Visalia", H2 "Sell My
  House Fast in Visalia, CA, As-Is"). City pages now show every purchase in that city (no
  6-card cap). The SFR Analytics line links to sfranalytics.com/investors/ca/visalia-ca.
  Anchors to the Visalia page: "We Buy Houses in Visalia" on every situation guide and the
  homepage Cities section, "Sell My House Fast in Visalia" on every blog post. Fresno got
  "Sell My House for Cash in Fresno" (H2) with "Sell My House As-Is in Fresno" and "Sell a
  Hoarder House in Fresno" (H3s).
- 2026-12-07 SEO audit Task 3 (edge-of-page-1 towns: Porterville, Reedley, Kingsburg, Dinuba,
  Springville, Sanger, Livingston, Chowchilla, Lemoore, Corcoran, Merced, Madera): each has its
  own hero line and a `searchSections` block in `lib/cities.ts` with H2s matching the Search
  Console searches ("We Buy Houses in Reedley", "Sell Your House for Cash in Sanger", "Sell My
  House Fast in Merced County"), written from that town's Census numbers and linking its combo
  pages and neighbors. 9 towns got Wikipedia-sourced history lines (`about` +
  `aboutSourceUrl` in `lib/cityFacts.ts`, shown with a source line). Madera's Wikipedia
  history section is flagged as unreliable, so it only got the name origin. `nearby` in
  cities.ts pins a town to the top of a page's "We Also Buy Houses Near" list (Porterville
  and Lindsay now link Springville, which had no nearby links). Titles unchanged.
- 2026-12-07 SEO audit Task 2 (second pass, Dominic chose D3 "trim"): each combo's statewide
  explanation paragraphs were cut to the local facts plus short links to the full guide, and
  11 generic FAQs that repeated on every city were dropped (the guides keep them). Shared
  text now: core 61.0%, whole body 73.4%, core without the sitewide offer form 58.8%
  (baseline 73.7% / 81.5%). Still above the 40% target. What is left in common is the
  page frame (process steps, checklist, sibling links, reviews). Getting under 40% needs
  hand-written copy per page; Visalia first if Dominic wants it.
- 2026-12-07 SEO audit Task 1 (health check, `scripts/seo-health.mjs` on a mocked build):
  /we-buy-houses/selma, /wasco and the /we-buy-houses hub plus all 90 combo pages build,
  self-canonical, no noindex, in the sitemap. Combo pages get 7 to 22 internal links
  (median 15; Madera and Merced lowest at 7). Every city page links all 6 of its combos.
  Nothing needed fixing; their drop in Search Console is not a technical problem.
- 2026-12-04: Partner page moved to `/partner` (`app/partner/page.tsx`, self-canonical,
  sitemap). Header Partner button, footer, contact, llms.txt, site map diagram and blog
  link all point there. `/partners` and the old `/partners/agents` 308-redirect to
  `/partner` (next.config.js).
- 2026-11-24 (v2): /deals rebuilt per Dominic. Header has the HJ logo. Order: Add New
  Deal, search, stats. Statuses: New Lead, Contacted, Offer Sent, Contract Signed, Escrow
  Opened, Closed. Privacy: RLS shows full rows only to the owner (`created_by`); everyone
  sees address/status/type/date/owner of every deal via `deal_directory()`. Ownerless
  seed deals show "House Junkies". Duplicate address check on Add ("That deal has
  already been submitted by ..."), matching in `lib/deals/address.ts`. Add Deal is a
  7 step wizard (address, type, ARV + up to 5 comps, sqft + rehab level incl. Clean Out
  $15, finders fee min $2,000, hold 3/6/9/12 months at 10%, listing Legacy 6% or self
  3%) then results: Our Max Offer = purchase price that leaves 20% profit on all-in,
  Opening Offer = 25%, both rounded down to $500 (`lib/deals/calc.ts`). Success screen
  then "Add More Info" CRM (`components/deals/DealDetail.tsx`, + Add Info menu). DB
  changes in `supabase/deals_v2.sql`.
- 2026-11-24: Internal deal tracker at `/deals` merged to main. Supabase project
  `housejunkies-site` (ref eivcvkobsaamefnsqyfc, org 14dayscash's Org) created in
  this session; it holds the site tables from `supabase/schema.sql` plus `deals`.
  The old Supabase account's login is unknown, so its data was not moved.
- 2026-11-08 (night): Homepage order changed by Dominic to: Header, Hero, Stats bar,
  How It Works, Cash vs Listing (#compare), Situations, Reviews, soft CTA, Cities,
  Recent Purchases, One Call One Team, FAQ (#faq), Explore, Footer.
- 2026-11-08 (later): Every remaining page moved to the new look in one push:
  city (63), city + situation (90), situation (13), county (10), contact,
  how-it-works, partners/agents, construction, reviews, projects/[slug],
  buy/[type], blog index, get-offer-success, 404. Same words, H1/H2/H3 keyword
  headings, FAQs, schema and URLs; only the containers changed. New shared
  helpers in Shared.tsx: Section, Pills, CheckList, FactList, OfferCard
  (sidebar form with "Get Your FREE Offer" top), Sources, cardCls;
  ReviewsSection now takes title/sub/children. CityFactsSection restyled.
  All arrow links are Title Case. Dominic: do not police his figures ("7 to 30
  days", "as little as 7", private capital/lenders, older SFR numbers are fine).
- 2026-11-08: Site-wide overhaul to match the homepage. Shared sections live in
  `components/sections/Shared.tsx` (PageHero, SectionHeader, ReviewsSection,
  CompareMini/CompareCards, SituationGrid, CountyGrid, FaqList) with content in
  `lib/homeContent.ts`. Every major page ends with the Google review slider.
  Overhauled: /get-offer (Get Your FREE Offer on the form, Why Choose Us box),
  /how-we-calculate-your-offer, /sell-your-house, /we-buy-houses, /projects (stat
  line and Featured Renovation removed), /buy, /compare (check vs X cards),
  /about (AI team photo removed, less ego, same facts), /team, /team/[slug], /faq
  (dropdowns, "House Junkies Frequently Asked Questions"). /explore untouched.
- 2026-11-07: Homepage revamp finished (order: Header, Hero, Stats bar, How It Works,
  Situations, Cities by county, Google review slider, Recent Purchases snapshot,
  Cash vs Listing comparison (#compare), One Call One Team (vertical integration),
  soft CTA with Visit in Person, 8-question FAQ dropdown (#faq), site map button,
  Footer). Desktop header: once the sticky offer shows, the glowing offer form
  REPLACES the nav links (logo left, phone right). Phones: floating card under the
  header. **Standing rule (Dominic): the homepage carries the internal linking, and
  homepage buttons keep the visitor on the homepage (jump to #compare, #faq, etc.)
  unless the link is clearly to a specific page (projects, FAQ page, about, team).**
- 2026-11-06: Homepage header + hero overhaul (Dominic's mockup, modeled on Home
  Helpers / Dean Rogers). Header: original small logo + "House Junkies" wordmark
  (Dominic preferred it over the full logo), About/FAQ/Reviews/Projects/Blog/Partner/
  Contact centered, yellow phone pill. The We Buy Houses and Situations dropdowns
  were removed from the desktop nav at his request (mobile menu and footer keep
  them). Hero: office photo background (desktop uses a tighter crop,
  `hero-office-desktop.jpg`, so the House Junkies sign shows), 50% black overlay,
  Abel cutout left with name block ("CEO & Owner" is Dominic's wording), white
  card right with the H1 "Sell Your Home Fast in the Central Valley!", "Get Your
  FREE Offer in Less Than 24 Hours", address + Get My Offer, 3 checkmarks, Google
  + BBB badges. Hero is one screen tall on desktop (fits 1365x600 with no scroll).
  Do not change colors or fonts from his mockups.
- 2026-11-06: Blog: FAQ is a native dropdown (details/summary), post hero image is
  small inside the black header with a thin white border, hero images are free
  Unsplash stock. Vercel preview deploys fail on this project (production is
  fine); judge deploys by the Production deployment status, not the commit status.
- 2026-11-06: Blog page upgraded live on main; drafts wait on branch `blog-drafts`: `components/BlogBody.tsx`
  renderer, BlogPosting + Breadcrumb schema on every post, FAQPage schema, byline
  links to team page, per-file posts in `lib/posts/`. Old 3 posts render unchanged.
- 2026-11-06: Built BLOG_BRAIN.md from all 13 posts and BLOG_GAP_LIST.md (about 115
  post ideas from Home Helpers' ~385 posts). Plan: upload 1 = blog posts, upload 2 =
  more city + situation pages. Funding wording changed to option B (see section 4).
  Facts confirmed: 30+ buys in 6 months, $45M+ volume, ~50 employees, Legacy 220+
  agents and 80+ sales / $30M+ a month, $1M+ paid to partners.
- 2026-10-16: Strategy change from Dominic: match and beat competitors on page volume
  and search coverage (see STRATEGY in section 5). Unique content per page is the
  only guardrail.
- 2026-10-16: Indexing audit from Search Console (68 indexed, 11 duplicate without
  user-selected canonical, 19 discovered not indexed, 2 www redirects, 1 old noindex).
  Cause: thin or template-heavy pages (small cities, contact, FAQ, construction,
  partners) plus a young domain with a big new batch in the crawl queue. Canonicals,
  robots and sitemap were all correct. The www redirect is normal. The homepage
  noindex was from before the repo existed (old Base44 site).
- 2026-10-16: Expanded contact, FAQ (12 to 30 questions, grouped), construction and
  partners pages. Added `lib/cityFacts.ts` and `CityFactsSection` to all 63 city
  pages. Corrected 43 city populations to the 2020 Census count (several were old
  rounded numbers, for example Clovis, Hollister, Los Banos, Marina). Fixed the
  Los Banos "county seat" line (Los Banos is not a county seat).

- 2026-10-15: 90 combo pages (15 cities x 6 situations) with sourced local facts.
- 2026-10-15: Situation pages got Visalia/Tulare County sections, more FAQs, new
  titles (old titles are in the commit message of 11c5730). Visalia page got real
  Google reviews and "Part of Ulloa Investment Group". Abel's Person schema has Instagram.
- 2026-10-14: Acquisitions feature merged (/projects gallery, detail pages, /buy
  listings). Blog post "A Snapshot of What We Have Been Buying" published.
- 2026-10-14: A "simplify" pass that cut detail was reverted. Rule: plain words, full detail.
- 2026-10-08: Duplicate brand in titles fixed, keyword city headings, hoarder page,
  construction page, buy pages, homepage title test.

## 10. Open items

- /deals v3 + /admin (2026-11-24): deal page shows the live OFFER BREAKDOWN with
  editable rehab level, timeline, interest, closing cost and finders fee
  (`components/deals/OfferEditor.tsx`), up to 5 photos per deal (private bucket
  `deal-photos`, path `<user id>/<deal id>/<file>.jpg`, `DealPhotos.tsx`), and Deal Info
  that reads as fixed boxes with an EDIT button (`DealInfo.tsx`). `/admin`
  (`AdminApp.tsx`) is a read-only view of every account and deal for admins in
  `public.admins` (add with `select private.make_admin('email');`). Admins can read
  every deal, so /deals filters My Deals by `created_by`. DB: `supabase/deals_v3.sql`.
- /deals + /admin look (Dominic, 2026-11-24): dark app style (black page, charcoal
  cards, yellow actions, green money), no site header/footer (`HideOnInternal`), sticky black
  top bar, phone floating pill bar (Home, yellow +, Profile; sticky in the page flow,
  NOT position fixed, because iPhone Safari drops fixed bars mid-screen), Profile shows
  only name, email, deal count and sign out (no admin link; admins go to /admin), photo cover cards, "Pipeline Value /
  Finders Fees" headline (open deals only, no extra subtext), one color per status
  (`STATUS_COLORS` in `components/deals/ui.tsx`), slide/count-up/confetti motion
  (keyframes at the end of `app/globals.css`). Keep new screens in this style.
- /hj-probate (Dominic, 2026-12-03): probate case suite for Dominic, Abel, Ciara and
  Stephanie (paralegal), same login and dark look as /deals. Access = `public.probate_members`
  (DB-enforced on every table and the `probate-files` bucket); turn on with the Probate
  Access switch in /admin or `select private.make_probate_member('email');`. Cases with 9
  statuses, Overview sections (Property, Estate and Court, Seller / Personal Rep, Estate
  Attorney, Contract and Escrow, Summary), Heirs (consent tracking), Dates (presets, past
  due / upcoming / done), Files (PDFs/scans up to 50 MB, categories), Notes (chat-style case
  log). Code: `components/probate/`, `lib/probate/types.ts`, `app/hj-probate/`.
  `/probate` redirects there (next.config.js); `/HJ-probate` capital versions go through
  `middleware.ts` (exact match, no loop). DB: `supabase/probate_v1.sql`.
  v2 (Dominic, 2026-12-03): calmer, larger type for our paralegal (less boxy, label/value
  rows). Case page KEEPS TABS (Overview, Heirs, Dates, Files, Notes); Dominic does not want
  the case info on one page. Overview = Upcoming Dates (next 3) + details; Estate Attorney
  removed from view. New Case is ONE long form, every field optional (blank address saves
  as "Address Not Added"). Plain Add Date form (no presets). Files look like a folder with
  category divider tabs. Pop-ups use `Sheet` (portal to body) so animated parents cannot
  trap them (that was the Add Heir bug). Notifications bell: DB triggers write
  `probate_events` for new case / new note / status change; `probate_seen` tracks read.
  DB: `supabase/probate_v2_notifications.sql`.
- 2026-12-01 incident: `private.make_admin` / `make_partner` / `set_display_name` used a
  parameter named `email`, which Postgres read as the `auth.users.email` column, so they
  matched EVERY user. Running the team list made all 22 accounts admins and partners.
  Fixed (they now use `$1`/`$2`) and the lists were reset: admins = Dominic, Abel;
  partners = Evan Rocha, Michael Candell, Arnold Valencia, MOB Strategies. In SQL
  functions never name a parameter the same as a column it is compared to.
- /admin accounts (2026-12-01): + ADD ACCOUNT and a pencil EDIT on each account card
  (name, email, new password, Team/Partner, Admin access). Runs `public.admin_save_user`
  (admins only, checked in the DB; you cannot remove your own admin access; partners
  cannot be admins). DB: `supabase/deals_v5_admin_accounts.sql`. DELETE ACCOUNT in the
  edit sheet runs `public.admin_delete_user` (admins only, not yourself); the person's
  deals are kept and become "House Junkies" (created_by set null). DB: `deals_v6_admin_delete.sql`.
- /deals partners (Dominic, 2026-11-26): outside wholesalers (e.g. Evan Rocha, Central
  Valley Homebuyer) are in `public.partners`. Same app and login; the DB limits them to
  their own deals (`deal_directory()` returns only theirs, Team Deals is hidden) and the
  duplicate check `find_existing_deal()` tells them only "House Junkies has already saved
  this deal!". Team still sees partner deals; /admin tags them PARTNER. Add one with
  `select private.add_partner('Name', 'email', 'password');`. DB: `supabase/deals_v4_partners.sql`.
  Later plan: a public App Store build where anyone snaps a photo, submits a deal and
  earns points for details (contact number, situation, and so on).
- /deals (Dominic, 2026-11-25): Add Deal is 5 steps (Address, ARV + comps, Rehab,
  Finders Fee, Timeline, then CALCULATE). New deals default to Flip and Legacy listing;
  Deal Type is changed next to Status on the deal page and Listing in the offer
  breakdown controls. Every dashboard stat box counts only the user's own deals.
- /deals text rule (Dominic, 2026-11-24): labels are Title Case ("6 Months") or ALL CAPS;
  only questions and small helper text use normal sentence case. Filters and stat
  labels are caps. Team Deals lists every deal, the user's own included.
- /deals: add team users with `supabase/team_users.sql` (one line per person:
  `select private.add_team_user('Name', 'email', 'password');` in the SQL editor; the
  helper is already installed). Display name = `raw_user_meta_data.display_name`.
  Turn off public sign ups. Seed has 16 deals; 2 more were mentioned (18) but not in the repo.
- Google Places autocomplete for address fields: code is in, needs an API key with
  billing (`NEXT_PUBLIC_GOOGLE_PLACES_API_KEY`). Dominic deferred it.
- Abel's Facebook URL for `sameAs` (only add a URL Dominic gives you).
- No official code enforcement source found yet for Clovis, Exeter, Lindsay, Delano,
  or county code agencies for Kings, Merced, Madera. Those pages use general wording.
- City pages: every city now has a Census data section and, for 29 of them, "about"
  history lines. Still to do: "about" lines for the other 25 cities, unique hero
  descriptions (47 of 63 still share one; the 12 Task 3 towns are done), and real purchases once Dominic adds them.
- Request indexing in Search Console for the pages changed in the Dec 2026 audit (Visalia,
  Fresno, the 12 Task 3 towns, code violations, the Visalia combos).
- Next waves under the new strategy: city + situation pages for all 63 cities,
  keyword variants, ZIP and neighborhood pages, then the big blog batch.
- Internal link block (links to the pages Google has not crawled yet) on the homepage
  and footer. Explained to Dominic, waiting on his yes.
- SEO audit Dec 2026, waiting on Dominic:
  - Combo pages are still about 61% shared text vs the 40% target. The 6 Visalia combos now
    open with 2 hand-written paragraphs each (`handWritten` in `lib/comboLocal.ts`, keyed
    "city/situation"). Next: Tulare, Porterville, Fresno the same way.
  - The disclosure form (TDS, Civil Code 1102.6) item wording used on the code violations
    page FAQ and draft could not be fetched to recheck (sites blocked); confirm before posting.
  - Off-site work from the audit (backlinks, Clever / HomeLight listings, spam link
    disavow, reviews) is his, not code.
- Blog content push (Dominic plans a big batch). Review push on the Google
  Business Profile. Listing-site and directory mentions.
- Better property photos to replace some current ones (921 S Cottage St first).
