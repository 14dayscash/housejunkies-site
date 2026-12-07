/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Probate suite lives at /hj-probate. Capitalized versions (/HJ-probate)
  // are handled in middleware.ts with an exact check, so nothing can loop.
  async redirects() {
    return [
      { source: "/probate", destination: "/hj-probate", permanent: false },
      // Partner page lives at /partner (Dominic, 2026-12-04). Old and plural
      // addresses forward there permanently so Google moves them over.
      { source: "/partners", destination: "/partner", permanent: true },
      { source: "/partners/agents", destination: "/partner", permanent: true },
    ];
  },
};

module.exports = nextConfig;
