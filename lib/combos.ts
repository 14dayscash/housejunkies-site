// City + situation combo pages: /we-buy-houses/[city]/[situation].
// Only the top cities get these, and only for the situations people actually
// search. Each page mixes three layers so no two read the same:
//   1. the situation basics (shared on purpose, the rules are the same statewide)
//   2. real local facts from lib/localFacts.ts (county court, recorder, the
//      city's own code enforcement office) and lib/cities.ts (market note,
//      neighborhoods, zip codes)
//   3. real House Junkies purchases in that city from lib/properties.ts
// Paragraphs may contain internal links written as [text](/path).

import { cities, type CityData } from "./cities";
import { countyFacts, cityCodeFacts, type Source } from "./localFacts";
import { propertiesIn } from "./properties";

export const comboCitySlugs = [
  "visalia", "tulare", "porterville", "fresno", "bakersfield", "hanford", "clovis", "dinuba",
  "selma", "exeter", "lindsay", "merced", "madera", "lemoore", "delano",
] as const;

export const comboSituationSlugs = [
  "probate", "foreclosure", "as-is", "fire-damage", "with-tenants", "code-violations",
] as const;

export type ComboSituation = (typeof comboSituationSlugs)[number];

export const comboLabels: Record<ComboSituation, string> = {
  probate: "Probate & Inherited",
  foreclosure: "Foreclosure",
  "as-is": "As-Is",
  "fire-damage": "Fire Damage",
  "with-tenants": "Rental With Tenants",
  "code-violations": "Code Violations",
};

export function isComboCity(slug: string) {
  return (comboCitySlugs as readonly string[]).includes(slug);
}
export function isComboSituation(slug: string): slug is ComboSituation {
  return (comboSituationSlugs as readonly string[]).includes(slug);
}

export function comboParams() {
  return comboCitySlugs.flatMap((city) => comboSituationSlugs.map((situation) => ({ city, situation })));
}

export type ComboContent = {
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string[];
  localHeading: string;
  local: string[];
  faqs: { question: string; answer: string }[];
  sources: Source[];
};

// Titles get " | House Junkies" (16 characters) added by the layout. Keep the
// whole thing at 60 or under: drop ", CA" first if a long city name needs it.
function fitTitle(title: string, fallback?: string) {
  if (title.length <= 44) return title;
  const noState = title.replace(/, CA$/, "");
  return noState.length <= 44 || !fallback ? noState : fallback;
}


function areaLine(c: CityData) {
  const hoods = c.neighborhoods.length ? c.neighborhoods.join(", ") : "";
  const zips = c.zipCodes.length ? c.zipCodes.join(", ") : "";
  if (hoods && zips) return `including ${hoods}, in zip codes ${zips}`;
  if (zips) return `in zip codes ${zips}`;
  return "";
}

function codeSentence(c: CityData) {
  const f = cityCodeFacts[c.slug];
  if (!f) return `Inside ${c.name} city limits, code problems are handled by the City of ${c.name}.`;
  return `Inside ${c.name} city limits, code problems go to ${f.agency}${f.phone ? `, reachable at ${f.phone}` : ""}. ${f.details}`;
}

function countyCodeSentence(c: CityData) {
  const k = countyFacts[c.county];
  if (!k?.codeAgency) return `Just outside city limits, ${c.county} handles code problems instead of the City.`;
  return `Just outside city limits, it is ${k.codeAgency} that handles code problems instead of the City.`;
}

const factIndex: Record<ComboSituation, number> = {
  probate: 0, foreclosure: 1, "as-is": 2, "fire-damage": 3, "with-tenants": 4, "code-violations": 0,
};

function snapshot(c: CityData, situation: ComboSituation) {
  const fact = c.quickFacts.length ? c.quickFacts[factIndex[situation] % c.quickFacts.length] : "";
  const bought = propertiesIn(c.name);
  const buys = bought.length
    ? ` House Junkies has bought ${bought.length === 1 ? "a house" : `${bought.length} houses`} in ${c.name} recently, including ${bought
        .slice(0, 2)
        .map((p) => p.street)
        .join(" and ")}, and you can see what we paid below.`
    : "";
  return `${fact}${buys}`.trim();
}

export function buildCombo(citySlug: string, situation: ComboSituation): ComboContent | null {
  const c = cities.find((x) => x.slug === citySlug);
  if (!c) return null;
  const snap = snapshot(c, situation);
  const k = countyFacts[c.county];
  const court = k?.court ?? `${c.county} Superior Court`;
  const recorder = k?.recorder ?? `${c.county} Recorder`;
  const code = cityCodeFacts[c.slug];
  const sources: Source[] = [...(k?.sources ?? [])];
  if (code && (situation === "code-violations" || situation === "fire-damage" || situation === "as-is" || situation === "with-tenants")) {
    sources.unshift(code.source);
  }
  const area = areaLine(c);
  const city = c.name;
  const countyLink = `/counties/${c.county.toLowerCase().replace(/\s+/g, "-")}`;

  switch (situation) {
    case "probate":
      return {
        metaTitle: fitTitle(`Sell an Inherited House in ${city}, CA`),
        metaDescription: `Inherited a house in ${city}? House Junkies buys probate and inherited houses as-is for cash, even full of belongings. Probate in ${c.county} explained.`,
        h1: `Sell an Inherited or Probate House in ${city}, CA`,
        intro: [
          `If you inherited a house in ${city}, or you are the executor of an estate that owns one, House Junkies can buy it as-is for cash, with the belongings still inside if that is easier. We are based in Visalia, we buy all over ${c.county}, and we have bought, renovated, and resold 350+ homes.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `How Probate Works for a ${city} House`,
        local: [
          `Because ${city} is in ${c.county}, a probate case for someone who lived there is filed with the ${court}. Once the executor or administrator has the court's authority to sell, the deed and sale paperwork are recorded with the ${recorder}, and any mortgage, back taxes and liens are paid off out of the sale at closing.`,
          `The full process, including the shorter petition for some family homes and selling your share before the estate closes, is in our [probate guide](/sell-your-house/probate) and our page on [selling an inherited house](/sell-your-house/inherited-property).`,
          `We buy inherited houses all over ${city}${area ? `, ${area}` : ""}, and across [${c.county}](${countyLink}).`,
        ],
        faqs: [
          { question: `Where is probate filed for a house in ${city}?`, answer: `Probate is filed in the Superior Court of the county where the person lived. For ${city}, that is the ${court}.` },
          { question: `How fast can House Junkies close on an inherited ${city} house?`, answer: "Once the person signing has legal authority to sell, we can usually close in one to two weeks, depending on title." },
        ],
        sources,
      };

    case "foreclosure":
      return {
        metaTitle: fitTitle(`Sell a House in Foreclosure in ${city}, CA`),
        metaDescription: `Behind on payments on a ${city} house? See how foreclosure works in ${c.county} and how House Junkies can buy your house for cash before the sale date.`,
        h1: `Sell a House in Foreclosure in ${city}, CA`,
        intro: [
          `If you are behind on payments on a ${city} house, you likely have more time and more options than you think. House Junkies, a Visalia company, can buy your house for cash before the sale date. As long as the sale covers what you owe, your loan and the past-due amount are paid off at closing, the foreclosure stops, and any equity left over goes to you.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `Foreclosure in ${city} and ${c.county}`,
        local: [
          `For a ${city} house, the Notice of Default and later the Notice of Trustee Sale are recorded with the ${recorder}, which makes them public record.${k?.taxSale ? ` Unpaid property taxes are a separate risk: ${k.taxSale}` : ""}`,
          `The timeline, all 5 of your options and free HUD-approved counseling are in our [California foreclosure guide](/sell-your-house/foreclosure). If back taxes or other liens are part of it, see [selling a house with liens](/sell-your-house/liens).`,
          `We buy houses facing foreclosure all over ${city}${area ? `, ${area}` : ""}, and across [${c.county}](${countyLink}).`,
        ],
        faqs: [
          { question: `How long does foreclosure take on a ${city} house?`, answer: "California foreclosures usually take at least about 230 days from the first missed payment to a sale, and often longer. That is time you can use." },
          { question: `Is my foreclosure public record in ${c.county}?`, answer: `Yes. The Notice of Default and the Notice of Trustee Sale are recorded with the ${recorder}, so anyone can look them up.` },
          { question: `What if I owe more on my ${city} house than it is worth?`, answer: "Then the lender has to agree to take less, which is called a short sale. Call us and we will tell you honestly whether a cash sale can work." },
        ],
        sources,
      };

    case "as-is":
      return {
        metaTitle: fitTitle(`Sell My House As-Is in ${city}, CA`),
        metaDescription: `Sell your ${city} house as-is for cash. No repairs, no cleaning, no showings. House Junkies buys fixer-uppers and houses that need a full rehab.`,
        h1: `Sell My House As-Is in ${city}, CA`,
        intro: [
          `No repairs, no cleaning, no showings. House Junkies buys ${city} houses as-is, from small fixer-uppers to houses that need a full gut, and our own licensed crew, House Junkies Construction (CA LIC#1077593), does the work after we close.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `Selling an As-Is House in ${city}`,
        local: [
          `We buy as-is houses all over ${city}${area ? `, ${area}` : ""}, across [${c.county}](${countyLink}).`,
          `${codeSentence(c)} If your house has open city violations, see [selling a house with code violations](/sell-your-house/code-violations).`,
          `See how repairs turn into a number on [how we calculate your offer](/how-we-calculate-your-offer), compare it with listing on [cash offer vs. listing](/compare), or read the full guide to [selling a house as-is](/sell-your-house/as-is).`,
        ],
        faqs: [
          { question: `Will you buy my ${city} house if it needs a new roof or foundation work?`, answer: "Yes. Big repairs are exactly what we price in. Our own licensed crew does the work after we close." },
          { question: `How do you figure out your offer on a ${city} house?`, answer: `We start with what the house would sell for fixed up in ${city}, subtract our real repair cost, holding costs, and closing costs, and show you the numbers.` },
        ],
        sources,
      };

    case "fire-damage":
      return {
        metaTitle: fitTitle(`Sell a Fire Damaged House in ${city}, CA`),
        metaDescription: `Had a house fire in ${city}? House Junkies buys fire-damaged houses as-is, with or without an open insurance claim. Our own licensed crew does the rebuild.`,
        h1: `Sell a Fire Damaged House in ${city}, CA`,
        intro: [
          `A house fire changes what a house is worth and what it costs to fix. House Junkies buys fire-damaged houses in ${city} as-is, with or without an open insurance claim, and our own licensed crew, House Junkies Construction (CA LIC#1077593), does the rebuild after we close.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `After a House Fire in ${city}`,
        local: [
          c.slug === "visalia"
            ? "Rebuilding a burned house in Visalia means going through the City's Permit Counter at City Hall East, 315 E. Acequia Ave., (559) 713-4444, and the City only issues permits to the owner or a state-licensed contractor."
            : `Rebuilding a burned house in ${city} takes permits from the City of ${city}, and the work has to be done by the owner or a state-licensed contractor.`,
          `A burned house that sits open can also draw code complaints. ${codeSentence(c)} ${countyCodeSentence(c)}`,
          `Insurance claims, red tags and the 2026 building code are covered in our full page on [selling a fire damaged house](/sell-your-house/fire-damage).`,
        ],
        faqs: [
          { question: `Can I sell my ${city} house before the insurance claim is settled?`, answer: "Yes. We can factor an open claim into the offer, or buy the house as-is if you would rather not deal with the claim at all." },
          { question: `Do I need permits to rebuild after a fire in ${city}?`, answer: `Yes. Rebuilding needs permits from the City of ${city}. If you sell to House Junkies, our licensed crew handles the permits.` },
        ],
        sources,
      };

    case "with-tenants":
      return {
        metaTitle: fitTitle(`Sell a House With Tenants in ${city}, CA`),
        metaDescription: `Tired of being a landlord in ${city}? House Junkies buys rentals, duplexes, and small multi-family properties with tenants in place, as-is, for cash.`,
        h1: `Sell a House or Rental With Tenants in ${city}, CA`,
        intro: [
          `Tired of being a landlord in ${city}? House Junkies buys occupied rentals, from single family houses to duplexes and small multi-family buildings, with the tenants still in place. No evictions, no repairs, and no showings that disrupt your tenants for months.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `Selling an Occupied Rental in ${city}`,
        local: [
          ...(c.slug === "madera"
            ? [`Madera runs a rental registration program, and registered rentals get routine inspections from the City's Code Enforcement office at (559) 661-5114.`]
            : []),
          `A sale does not end a lease: the buyer becomes the landlord, and we either keep the tenant or work out a fair, voluntary move-out after closing. The Tenant Protection Act and notice rules are in our guide to [selling a rental with tenants](/sell-your-house/with-tenants).`,
          `See everything about how we [buy houses in ${city}](/we-buy-houses/${c.slug}), across [${c.county}](${countyLink}).`,
        ],
        faqs: [
          { question: `Do I need to evict my ${city} tenant before selling?`, answer: "No. We buy occupied rentals and take over the situation after closing." },
          { question: `Do you buy duplexes and small apartment buildings in ${city}?`, answer: `Yes. We buy single family rentals, duplexes, and small multi-family properties across ${city} and ${c.county}.` },
        ],
        sources,
      };

    case "code-violations":
      return {
        metaTitle: fitTitle(`Sell a House With Code Violations in ${city}, CA`, `Code Violations in ${city}? Sell As-Is`),
        metaDescription: `Got a code violation or city notice on a ${city} house? House Junkies buys houses with open violations as-is. See who handles code enforcement in ${city}.`,
        h1: `Sell a House With Code Violations in ${city}, CA`,
        intro: [
          `Open code violations make a house hard to finance and hard to insure, which scares off most buyers. House Junkies buys ${city} houses with open violations, red tags, and unpaid code fees as-is, and handles the city process ourselves after we close.`,
          c.marketNote,
          snap,
        ].filter(Boolean),
        localHeading: `Code Enforcement in ${city}`,
        local: [
          codeSentence(c),
          countyCodeSentence(c),
          `Unpaid code costs can become a lien, which gets paid off through escrow at closing. More on [selling a house with code violations](/sell-your-house/code-violations) and [selling a house with liens](/sell-your-house/liens).`,
        ],
        faqs: [
          {
            question: `Who handles code enforcement in ${city}?`,
            answer: code
              ? `Inside city limits, it is ${code.agency}${code.phone ? ` at ${code.phone}` : ""}. Outside city limits, ${c.county} handles it.`
              : `Inside city limits, the City of ${city} handles it. Outside city limits, ${c.county} does.`,
          },
          { question: `Can I sell a red-tagged house in ${city}?`, answer: "Yes. A red tag means nobody can live there until it is fixed, but you can still sell it to us as-is." },
        ],
        sources,
      };
  }
}
