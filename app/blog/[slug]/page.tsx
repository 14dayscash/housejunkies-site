import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageTitle } from "@/lib/seoTitle";
import Link from "next/link";
import { houseJunkiesPosts, getHouseJunkiesPost } from "@/lib/houseJunkiesPosts";
import { cities } from "@/lib/cities";
import { situations } from "@/lib/situations";
import { ContactForm } from "@/components/ContactForm";
import { BlogBody } from "@/components/BlogBody";
import { BlogPostingJsonLd, FaqJsonLd, BreadcrumbJsonLd } from "@/components/JsonLd";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return houseJunkiesPosts.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const post = getHouseJunkiesPost(params.slug);
  if (!post) return {};
  return {
    title: pageTitle(post.metaTitle ?? post.title),
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.metaTitle ?? post.title,
      description: post.excerpt,
      type: "article",
      url: `/blog/${post.slug}`,
      ...(post.heroImage ? { images: [{ url: post.heroImage.src, alt: post.heroImage.alt }] } : {}),
    },
  };
}

export default function BlogPostPage({ params }: { params: { slug: string } }) {
  const post = getHouseJunkiesPost(params.slug);
  if (!post) notFound();

  return (
    <div>
      <BlogPostingJsonLd
        slug={post.slug}
        title={post.title}
        description={post.excerpt}
        datePublished={post.date}
        dateModified={post.updated}
        authorName={post.author}
        authorSlug={post.authorSlug}
        image={post.heroImage?.src}
      />
      {post.faqs && post.faqs.length > 0 && <FaqJsonLd items={post.faqs} />}
      <BreadcrumbJsonLd
        items={[
          { name: "Home", url: site.url },
          { name: "Blog", url: `${site.url}/blog` },
          { name: post.title, url: `${site.url}/blog/${post.slug}` },
        ]}
      />
      <section className="bg-brand-black text-white">
        <div
          className={`mx-auto px-4 py-12 md:py-14 ${
            post.heroImage
              ? "grid max-w-5xl items-center gap-8 md:grid-cols-[minmax(0,1fr)_320px]"
              : "max-w-3xl"
          }`}
        >
          <div>
            <p className="text-xs text-white/50">
              {post.date} · {post.category} · By{" "}
              {post.authorSlug ? (
                <Link href={`/team/${post.authorSlug}`} className="underline decoration-dotted underline-offset-2 hover:text-brand-yellow">
                  {post.author}
                </Link>
              ) : (
                post.author
              )}
              {post.updated && post.updated !== post.date ? ` · Updated ${post.updated}` : ""}
            </p>
            <h1 className="mt-2 text-3xl font-bold md:text-4xl">{post.title}</h1>
          </div>
          {post.heroImage && (
            <img
              src={post.heroImage.src}
              alt={post.heroImage.alt}
              className="aspect-[4/3] w-full max-w-sm rounded-lg border border-white object-cover"
            />
          )}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12">
        {post.summary && post.summary.length > 0 && (
          <div className="mb-8 rounded-lg border border-brand-yellow/40 bg-brand-yellow/5 p-5">
            <div className="text-sm font-bold uppercase tracking-wide text-brand-yellow-dark">
              Quick Summary
            </div>
            <ul className="mt-3 space-y-2">
              {post.summary.map((point, i) => (
                <li key={i} className="flex gap-2 text-gray-700">
                  <span className="mt-1 text-brand-yellow-dark">•</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <BlogBody body={post.body} faqs={post.faqs} />

        {post.links && post.links.length > 0 && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">Links</h2>
            <ul className="mt-3 space-y-1">
              {post.links.map((l) => (
                <li key={l.url}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-brand-yellow-dark hover:underline"
                  >
                    {l.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-4">
        <h2 className="text-lg font-bold text-brand-black">Top Cities We Buy In</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {cities.filter((c) => c.featured).slice(0, 5).map((c) => (
            <Link
              key={c.slug}
              href={`/we-buy-houses/${c.slug}`}
              className="rounded-full border border-gray-300 px-4 py-2 text-sm text-brand-black hover:border-brand-yellow-dark hover:text-brand-yellow-dark"
            >
              {c.name}
            </Link>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          <Link href="/we-buy-houses/visalia" className="text-sm font-semibold text-brand-yellow-dark hover:underline">
            Sell My House Fast in Visalia →
          </Link>
          <Link href="/we-buy-houses" className="text-sm font-semibold text-brand-yellow-dark hover:underline">
            See Every City We Serve →
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-12">
        <h2 className="text-lg font-bold text-brand-black">Common Situations</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {situations.slice(0, 5).map((s) => (
            <Link
              key={s.slug}
              href={`/sell-your-house/${s.slug}`}
              className="rounded-full border border-gray-300 px-4 py-2 text-sm text-brand-black hover:border-brand-yellow-dark hover:text-brand-yellow-dark"
            >
              {s.navLabel}
            </Link>
          ))}
        </div>
        <Link href="/sell-your-house" className="mt-3 inline-block text-sm font-semibold text-brand-yellow-dark hover:underline">
          See Every Situation We Buy →
        </Link>
      </section>

      <section className="bg-gray-50">
        <div className="mx-auto max-w-2xl px-4 py-14">
          <h2 className="text-center text-xl font-bold text-brand-black">
            Have a Property You Need to Sell?
          </h2>
          <div className="mt-6">
            <ContactForm />
          </div>
        </div>
      </section>
    </div>
  );
}
