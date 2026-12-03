/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Probate suite lives at /hj-probate. Capitalized versions (/HJ-probate)
  // are handled in middleware.ts with an exact check, so nothing can loop.
  async redirects() {
    return [{ source: "/probate", destination: "/hj-probate", permanent: false }];
  },
};

module.exports = nextConfig;
