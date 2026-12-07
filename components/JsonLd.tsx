import { site } from "@/lib/site";

// Corrected Organization + LocalBusiness + Person schema.
// Replaces the broken block from the Base44 app (wrong url, wrong sameAs, address
// conflicting with the GBP). Everything here pulls from lib/site.ts - update there,
// this component never needs to change.

export function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": ["RealEstateAgent", "LocalBusiness"],
    "@id": `${site.url}/#organization`,
    name: site.name,
    alternateName: site.shortName,
    url: site.url,
    description: site.description,
    telephone: site.phoneE164,
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      postalCode: site.address.postalCode,
      addressCountry: site.address.country,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: site.geo.latitude,
      longitude: site.geo.longitude,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:00",
        closes: "17:00",
      },
    ],
    parentOrganization: { "@type": "Organization", name: site.parentOrganization, sameAs: site.parentOrganizationSameAs },
    sameAs: site.sameAs,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function PersonJsonLd({
  name,
  jobTitle,
  slug,
  image,
  description,
  knowsAbout,
  telephone,
  sameAs,
}: {
  name: string;
  jobTitle: string;
  slug?: string;
  image?: string;
  description?: string;
  knowsAbout?: string[];
  telephone?: string;
  sameAs?: string[];
}) {
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    jobTitle,
    worksFor: { "@id": `${site.url}/#organization` },
  };
  if (slug) {
    data["@id"] = `${site.url}/team/${slug}#person`;
    data.url = `${site.url}/team/${slug}`;
  }
  if (image) data.image = image;
  if (description) data.description = description;
  if (knowsAbout?.length) data.knowsAbout = knowsAbout;
  if (telephone) data.telephone = telephone;
  if (sameAs?.length) data.sameAs = sameAs;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function FaqJsonLd({
  items,
}: {
  items: { question: string; answer: string }[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// Attaches AggregateRating + individual Review objects to the same
// Organization @id used site-wide. Google explicitly excludes "self-serving"
// reviews (an entity's own reviews on its own site) from showing rich-result
// stars, per their Sept 2019 policy - this is implemented correctly and
// matches visible page content exactly (required either way, or it risks a
// manual action for mismatched markup), but it may not produce stars in
// search regardless of correctness. Only pass reviews that have real text;
// star-only reviews (no written text) are reflected in the aggregate
// count/value but not as individual Review objects, since there's no real
// reviewBody to attach.
export function ReviewJsonLd({
  ratingValue,
  reviewCount,
  reviews,
}: {
  ratingValue: number;
  reviewCount: number;
  reviews: { author: string; rating: number; text: string }[];
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${site.url}/#organization`,
    name: site.name,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: ratingValue.toFixed(1),
      reviewCount,
      bestRating: "5",
    },
    review: reviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: "5",
      },
      reviewBody: r.text,
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

// BlogPosting schema for House Junkies blog posts. The author is a real Person
// tied to their team page, and the publisher points at the sitewide
// Organization @id so Google connects the post to the business.
export function BlogPostingJsonLd({
  slug,
  title,
  description,
  datePublished,
  dateModified,
  authorName,
  authorSlug,
  image,
}: {
  slug: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  authorName: string;
  authorSlug?: string;
  image?: string;
}) {
  const toIso = (d: string) => {
    const t = new Date(d);
    return isNaN(t.getTime()) ? d : t.toISOString().slice(0, 10);
  };
  const url = `${site.url}/blog/${slug}`;
  const data = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title,
    description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: toIso(datePublished),
    dateModified: toIso(dateModified ?? datePublished),
    author: authorSlug
      ? { "@type": "Person", name: authorName, url: `${site.url}/team/${authorSlug}` }
      : { "@type": "Organization", name: authorName, url: site.url },
    publisher: { "@id": `${site.url}/#organization` },
    ...(image ? { image: image.startsWith("http") ? image : `${site.url}${image}` } : {}),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
