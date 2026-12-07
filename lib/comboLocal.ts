// Page-specific content for the 90 city + situation pages (SEO audit Dec 2026,
// Task 2). Everything here is built from data that is already sourced in this
// repo, so nothing is invented:
//   - U.S. Census Bureau QuickFacts numbers in lib/cityFacts.ts
//   - real House Junkies purchases in lib/properties.ts
//   - the city's history lines in lib/cityFacts.ts ("about")
// Each situation uses DIFFERENT numbers, so a city's six pages do not repeat
// each other, and each city's numbers differ, so the same situation reads
// differently from town to town. Math shown on the page is plain arithmetic on
// those sourced numbers, and every block names its source.

import { californiaBaseline as CA, cityFacts } from "./cityFacts";
import { newestFirst, propertiesIn, money, num, monthYear, type Property } from "./properties";
import type { CityData } from "./cities";
import type { ComboSituation } from "./combos";
import type { Source } from "./localFacts";

export type ComboLocal = {
  heading: string;
  paragraphs: string[];
  facts: { label: string; value: string }[];
  faqs: { question: string; answer: string }[];
  sources: Source[];
};

const pct = (n: number) => `${n.toFixed(1)}%`;
const share = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;
const compare = (a: number, b: number, more: string, less: string) => (a > b ? more : a < b ? less : "the same as");

// Example house size used for the repair math. Real purchases in the city
// replace it when we have them.
const EXAMPLE_SQFT = 1200;

function purchaseLine(p: Property) {
  const kind = p.type.toLowerCase().replace("multi family property", "multi-family property");
  const size = p.sqft ? `${num(p.sqft)} square foot ` : "";
  const after =
    p.status === "Sold" && p.soldPrice
      ? `, renovated it with our own crew, and sold it for ${money(p.soldPrice)}`
      : p.status === "For Sale" && p.listPrice
        ? `, and after our renovation it is listed at ${money(p.listPrice)}`
        : p.status === "Rented" && p.rentPerMonth
          ? `, and it is now rented at ${money(p.rentPerMonth)} a month`
          : "";
  return `In ${monthYear(p.purchased)} we bought ${p.street}, a ${size}${kind}, for ${money(p.purchase)}${after}.`;
}

export function buildComboLocal(c: CityData, situation: ComboSituation): ComboLocal | null {
  const f = cityFacts[c.slug];
  if (!f || !f.medianHomeValue || !f.ownerOccupiedRate) return null;
  const city = c.name;
  const v = f.medianHomeValue;
  const census: Source = { label: `U.S. Census Bureau QuickFacts, ${city}`, url: f.sourceUrl };
  const bought = newestFirst(propertiesIn(city));
  const buys = bought.map(purchaseLine);
  const grew = f.popEstimate2025 ? ((f.popEstimate2025 - f.pop2020) / f.pop2020) * 100 : null;
  const about = f.about ?? [];
  const aboutLine = (i: number) => (about.length ? about[i % about.length] : "");

  switch (situation) {
    case "probate": {
      const under = v < 750000;
      return {
        heading: `Inherited Houses in ${city} by the Numbers`,
        paragraphs: [
          `The Census Bureau puts the median value of an owner-occupied home in ${city} at ${money(v)}, ${compare(v, CA.medianHomeValue, "above", "below")} the California median of ${money(CA.medianHomeValue)}. ${pct(f.ownerOccupiedRate)} of ${city} homes are lived in by the people who own them, against ${pct(CA.ownerOccupiedRate)} statewide.`,
          under
            ? `That matters for probate. Since April 1, 2025, a California primary residence worth up to $750,000 may be able to pass to heirs through a shorter court petition instead of full probate. A ${city} home at the median value is ${money(750000 - v)} under that limit. What counts is the gross value of the home on the date of death, so an appraisal or a probate referee decides it for your house, not the city median.`
            : `That matters for probate. Since April 1, 2025, a California primary residence worth up to $750,000 may be able to pass to heirs through a shorter court petition. The median ${city} home is ${money(v - 750000)} over that limit, so many ${city} estates still go through full probate. What counts is the value of your house on the date of death.`,
          ...(buys.length ? [`Some of the ${city} houses we have bought ourselves: ${buys.slice(0, 3).join(" ")}`] : []),
          ...(aboutLine(0) ? [aboutLine(0)] : []),
        ],
        facts: [
          { label: `Median home value, ${city}`, value: money(v) },
          { label: "Shorter-petition limit for a primary residence", value: "$750,000" },
          { label: `Owner-occupied homes, ${city}`, value: pct(f.ownerOccupiedRate) },
          { label: "People per household", value: `${f.personsPerHousehold ?? "-"} (California ${CA.personsPerHousehold})` },
        ],
        faqs: [
          {
            question: `Is a typical ${city} home under California's $750,000 limit for the shorter probate petition?`,
            answer: under
              ? `At the Census median of ${money(v)}, yes, by about ${money(750000 - v)}. The limit applies to the gross value of the actual home on the date of death, so get the value confirmed before choosing a path.`
              : `Not at the median. The Census puts ${city}'s median home value at ${money(v)}, which is over $750,000, so many ${city} estates need full probate.`,
          },
          {
            question: `What are inherited houses worth in ${city}?`,
            answer: `Every house is different, but the Census Bureau's median for an owner-occupied ${city} home is ${money(v)}. We give a written cash offer on your specific house within 24 hours.`,
          },
        ],
        sources: [census],
      };
    }

    case "foreclosure": {
      const inc = f.medianHouseholdIncome ?? 0;
      const ratio = inc ? v / inc : 0;
      const caRatio = CA.medianHomeValue / CA.medianHouseholdIncome;
      return {
        heading: `${city} Home Values and Incomes`,
        paragraphs: [
          inc
            ? `The median household in ${city} earns ${money(inc)} a year, ${compare(inc, CA.medianHouseholdIncome, "more than", "less than")} the California median of ${money(CA.medianHouseholdIncome)}, and the median owner-occupied home is worth ${money(v)}. That puts a typical ${city} home at about ${ratio.toFixed(1)} times a year of household income, compared with ${caRatio.toFixed(1)} times statewide.`
            : `The median owner-occupied home in ${city} is worth ${money(v)}, according to the Census Bureau.`,
          `Why it matters if you are behind: a house worth ${money(v)} with a smaller loan balance often has equity that a foreclosure sale would put at risk. Selling before the trustee sale lets you pay off the loan and the past-due amount at closing and keep what is left, instead of losing it at auction.`,
          ...(grew != null ? [`${city} grew from ${num(f.pop2020)} people in the 2020 Census to about ${num(f.popEstimate2025!)} by July 2025, a ${pct(grew)} change.`] : []),
          ...(buys.length ? [`Houses we have bought in ${city}: ${buys.slice(0, 2).join(" ")}`] : []),
        ],
        facts: [
          { label: `Median household income, ${city}`, value: inc ? money(inc) : "-" },
          { label: `Median home value, ${city}`, value: money(v) },
          { label: "Home value to income", value: inc ? `${ratio.toFixed(1)}x (California ${caRatio.toFixed(1)}x)` : "-" },
          { label: "Population change, 2020 to 2025", value: grew != null ? pct(grew) : "-" },
        ],
        faqs: [
          {
            question: `Do most ${city} homeowners facing foreclosure have equity?`,
            answer: `Many do. The Census puts the median ${city} home at ${money(v)}. If you owe less than your house is worth, selling before the sale date lets you keep the difference instead of losing it at auction.`,
          },
          {
            question: `What is the median household income in ${city}?`,
            answer: inc ? `${money(inc)} a year, according to the Census Bureau (${f.incomeLabel ?? "2020 to 2024"}).` : `The Census Bureau does not publish an income figure for ${city}.`,
          },
        ],
        sources: [census],
      };
    }

    case "as-is":
    case "fire-damage": {
      const fire = situation === "fire-damage";
      const sample = bought.find((p) => p.sqft > 300);
      const sqft = sample?.sqft ?? EXAMPLE_SQFT;
      const tiers = fire
        ? [
            { label: "Full rehab with fire damage ($90/sf)", rate: 90 },
            { label: "Badly burned house ($135/sf)", rate: 135 },
          ]
        : [
            { label: "Cosmetic ($35/sf)", rate: 35 },
            { label: "Heavier cosmetic ($45/sf)", rate: 45 },
            { label: "Full rehab ($65/sf)", rate: 65 },
          ];
      const sizeWords = sample ? `${sample.street}, a ${num(sqft)} square foot house we bought in ${city}` : `a ${num(sqft)} square foot ${city} house`;
      return {
        heading: fire ? `Fire Rebuild Costs Against ${city} Home Values` : `What Repairs Cost on a ${city} House`,
        paragraphs: [
          `Here is our own crew's pricing applied to ${sizeWords}, next to the ${city} median home value of ${money(v)} from the Census Bureau:`,
          ...tiers.map((t) => `${t.label}: about ${money(t.rate * sqft)}, or ${share(t.rate * sqft, v)} of the median ${city} home value.`),
          fire
            ? `That is before permits, holding costs and closing costs, which is why insurance money can fall short of a full rebuild. We price all of it in and buy the house as it sits.`
            : `Repairs that run ${share(65 * sqft, v)} of a house's value are hard to finance with a regular loan, which is why as-is ${city} houses mostly sell to cash buyers.`,
          ...(buys.length ? [`Real ${city} houses we bought and fixed: ${buys.slice(0, 2).join(" ")}`] : []),
          ...(aboutLine(fire ? 1 : 2) ? [aboutLine(fire ? 1 : 2)] : []),
        ],
        facts: [
          { label: `Median home value, ${city}`, value: money(v) },
          ...tiers.map((t) => ({ label: `${t.label} on ${num(sqft)} sq ft`, value: money(t.rate * sqft) })),
        ],
        faqs: [
          {
            question: fire ? `What does it cost to rebuild a burned house in ${city}?` : `How much would a full rehab cost on a ${city} house?`,
            answer: fire
              ? `Our crew prices fire rebuilds at about $90 per square foot, and up to $135 for a badly burned house. On ${sizeWords}, that is ${money(90 * sqft)} to ${money(135 * sqft)}, or ${share(90 * sqft, v)} to ${share(135 * sqft, v)} of the ${city} median home value.`
              : `At our $65 per square foot full-rehab price, ${sizeWords} would take about ${money(65 * sqft)}, which is ${share(65 * sqft, v)} of the ${money(v)} median ${city} home value.`,
          },
          {
            question: `What is the median home value in ${city}?`,
            answer: `${money(v)} for an owner-occupied home, according to the U.S. Census Bureau's 2020 to 2024 estimates.`,
          },
        ],
        sources: [census],
      };
    }

    case "with-tenants": {
      const renters = 100 - f.ownerOccupiedRate;
      const rent = f.medianRent ?? 0;
      return {
        heading: `Renting in ${city} by the Numbers`,
        paragraphs: [
          `About ${pct(renters)} of ${city} homes are rented, against ${pct(100 - CA.ownerOccupiedRate)} statewide.${rent ? ` The median gross rent in ${city} is ${money(rent)} a month, ${compare(rent, CA.medianRent, "more than", "less than")} the California median of ${money(CA.medianRent)}.` : ""}`,
          rent
            ? `Under the Tenant Protection Act, when an owner ends a lease for a no-fault reason, the tenant gets relocation help equal to one month's rent, or the last month's rent is waived. At ${city}'s median rent, that is about ${money(rent)}. Over a year, a ${city} rental at the median brings in about ${money(rent * 12)} before repairs, taxes and vacancies.`
            : `Under the Tenant Protection Act, when an owner ends a lease for a no-fault reason, the tenant gets relocation help equal to one month's rent, or the last month's rent is waived.`,
          ...(buys.length ? [`Rentals and houses we have bought in ${city}: ${buys.slice(0, 2).join(" ")}`] : []),
          ...(aboutLine(3) ? [aboutLine(3)] : []),
        ],
        facts: [
          { label: `Renter-occupied homes, ${city}`, value: pct(renters) },
          { label: `Median gross rent, ${city}`, value: rent ? `${money(rent)}/mo` : "-" },
          { label: "California median rent", value: `${money(CA.medianRent)}/mo` },
          { label: "People per household", value: `${f.personsPerHousehold ?? "-"}` },
        ],
        faqs: [
          {
            question: `How much relocation help would I owe a ${city} tenant?`,
            answer: rent
              ? `For a no-fault move-out under the Tenant Protection Act, it is one month's rent. At ${city}'s median rent of ${money(rent)}, that is about ${money(rent)}. If you sell to us with the tenant in place, you do not end the lease at all.`
              : "For a no-fault move-out under the Tenant Protection Act, it is one month's rent. If you sell to us with the tenant in place, you do not end the lease at all.",
          },
          {
            question: `How many homes in ${city} are rentals?`,
            answer: `About ${pct(renters)}, based on the Census Bureau's owner-occupied rate of ${pct(f.ownerOccupiedRate)} for ${city}.`,
          },
        ],
        sources: [census],
      };
    }

    case "code-violations": {
      return {
        heading: `${city} Housing at a Glance`,
        paragraphs: [
          `${city} covers about ${f.landAreaSqMi ?? "-"} square miles with roughly ${num(f.densityPerSqMi ?? 0)} people per square mile${f.incorporated ? `, and it was incorporated in ${f.incorporated}` : ""}. The median owner-occupied home there is worth ${money(v)}, and ${pct(100 - f.ownerOccupiedRate)} of homes are rented.`,
          `Fixing an open code case usually means permits, a licensed contractor and a reinspection, which takes time and money. When you sell to a cash buyer, the buyer takes on the open case and the repairs.`,
          ...(grew != null ? [`${city} went from ${num(f.pop2020)} people in 2020 to about ${num(f.popEstimate2025!)} in 2025 (${pct(grew)}).`] : []),
          ...(buys.length ? [`Houses we have bought in ${city}: ${buys.slice(0, 2).join(" ")}`] : []),
          ...(aboutLine(4) ? [aboutLine(4)] : []),
        ],
        facts: [
          { label: `Land area, ${city}`, value: f.landAreaSqMi ? `${f.landAreaSqMi} sq mi` : "-" },
          { label: "People per square mile", value: f.densityPerSqMi ? num(f.densityPerSqMi) : "-" },
          { label: `Median home value, ${city}`, value: money(v) },
          { label: "Renter-occupied homes", value: pct(100 - f.ownerOccupiedRate) },
        ],
        faqs: [
          {
            question: `What is a house with code violations worth in ${city}?`,
            answer: `Less than a house without them, by roughly what it costs to fix the problems. The ${city} median home value is ${money(v)} (Census Bureau). We take your fix-up cost off what the house would be worth fixed, and show you the numbers.`,
          },
        ],
        sources: [census],
      };
    }
  }
}

// Hand-written paragraphs for the pages that matter most (SEO audit Task 2,
// next step, Dec 2026). Visalia first: our home market. Keyed "city/situation".
// Facts here come from lib/localFacts.ts, lib/cityFacts.ts, lib/properties.ts
// and the live blog posts, nothing new. Add more cities the same way.
export const handWritten: Record<string, string[]> = {
  "visalia/probate": [
    "Most of the probate calls we take come from families who live somewhere else now and inherited a parent's house here in Visalia. The court case runs through Tulare County Superior Court, and the deed and any notices are recorded with the Tulare County Clerk-Recorder on S. Mooney Blvd. You do not have to come to town for every step. We do the walkthrough, send photos, and work with your probate attorney by phone and email.",
    "We are buying a probate house on Coppola Ave in Visalia right now. It came with $15,000 in unpaid probate attorney fees, delinquent taxes, code charges and a mortgage in foreclosure, and every one of those gets paid out of escrow at closing. Our probate team, Stephanie Young (paralegal) and Michael Brown (attorney), handles that kind of file every week. If you want the full step-by-step, read [how long a probate sale takes in Tulare County](/blog/how-long-probate-house-sale-tulare-county).",
  ],
  "visalia/foreclosure": [
    "If you are behind on a Visalia house, the notices that start the clock (the notice of default and later the notice of trustee's sale) are recorded with the Tulare County Clerk-Recorder. That means they are public, and that is why your mailbox suddenly fills up with letters from investors. Take a breath. Until the sale date, you still own the house and you can still sell it.",
    "With a Visalia median home value of $371,500, a lot of owners who are behind still have equity, and a sale pays off the loan and the past-due amount at closing so the rest goes to you. If you are thinking about every option, including a loan modification, our post on [facing foreclosure in Visalia](https://www.dominicmcclelland.com/blog/facing-foreclosure-visalia) walks through five of them with the pros and cons.",
  ],
  "visalia/as-is": [
    "Visalia has everything from older homes near downtown to newer houses on the north side, and as-is calls come from both. One of our recent Visalia buys is a 3 bedroom, 1,150 square foot house on S Crumal St built in 1970. Another is a 550 square foot, 1 bedroom house on Lincoln Rd built in 1949, which we have since sold. Different houses, same deal: the owner did not fix anything first.",
    "Selling as-is to us means no repair list from a buyer's inspector and no appraisal from a buyer's lender. We price the work using what House Junkies Construction actually pays to do it, and you can see [how we calculate your offer](/how-we-calculate-your-offer) before you ever call. If the house is in good shape, we will tell you to list it instead.",
  ],
  "visalia/fire-damage": [
    "After a fire in Visalia, the house usually cannot be lived in until it is rebuilt to code, and rebuilding means plans, City building permits and inspections. The water used to put the fire out can leave water damage too. Meanwhile, many owners are stuck paying the mortgage, insurance and rent somewhere else at the same time.",
    "We buy fire damaged houses in Visalia with or without an open insurance claim, and our own licensed crew, House Junkies Construction (CA LIC #1077593), does the rebuild after closing. If the house also has water damage from the fire hoses, read our post on [selling a house with water damage in Visalia](/blog/sell-water-damaged-house-mold-disclosure-visalia).",
  ],
  "visalia/with-tenants": [
    "About 39% of Visalia homes are rented, and the median rent is $1,490 a month (Census Bureau), so a lot of our Visalia calls come from landlords. Some have a great tenant and just want out of being a landlord. Some have a tenant who stopped paying. Either way, a sale does not end the lease, which is why most buyers who want to move in will pass on an occupied rental.",
    "We buy Visalia rentals with the tenant still there and take over as the landlord, so you do not have to serve notices or wait out an eviction before you sell. If the house also has problems the City has written up, see [selling a house with code violations in Visalia](/we-buy-houses/visalia/code-violations).",
  ],
  "visalia/code-violations": [
    "Inside Visalia city limits, code cases go to the Neighborhood Preservation Division at (559) 713-4534, and weeds, junk and fire hazards go to the Visalia Fire Department. In 2026 the City changed its rules: the time you get to fix a problem now depends on how serious it is, and owners have 60 working days to appeal a notice of correction.",
    "If the City cleans up the property and the bill goes unpaid, those costs can become a lien. We see that often, and it does not stop a sale: recorded code liens are paid at closing through escrow. For the whole picture, including what you have to tell a buyer, read [selling a house with code violations in California](/blog/sell-house-with-code-violations-california).",
  ],
};
