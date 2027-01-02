import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";
import { MOVED_URLS } from "./src/lib/retired-urls";

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,

  // Image optimisation
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 750, 828, 1080, 1200, 1920],
    // Next 16 only serves qualities listed here; anything else is coerced to
    // the nearest entry. 75 is the default, 90 is DETAIL_IMAGE_QUALITY
    // (src/lib/image-quality.ts) for photos, certificates and badges.
    qualities: [75, 90],
    minimumCacheTTL: 3600,
    remotePatterns: [
      { protocol: "https", hostname: "bilalahamad0.github.io" },
      { protocol: "https", hostname: "opengraph.githubassets.com" },
      { protocol: "https", hostname: "raw.githubusercontent.com" },
      { protocol: "https", hostname: "media.licdn.com" },
    ],
  },

  async redirects() {
    return [
      // Canonical WWW to non-WWW redirect
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "www.bilalahamad.com",
          },
        ],
        destination: "https://bilalahamad.com/:path*",
        permanent: true,
      },
      // The production deployment alias serves a full duplicate of the site.
      // Fold it into the canonical host the same way as www. Per-deployment
      // preview URLs have different hostnames and are unaffected.
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "resume-site-roan.vercel.app",
          },
        ],
        destination: "https://bilalahamad.com/:path*",
        permanent: true,
      },
      // Every URL the site once served that moved: renamed images, merged
      // pages, renamed posts. One list, checked against git history by
      // src/lib/retired-urls.test.ts, so a rename can't become a Search
      // Console "Not found (404)" again.
      ...MOVED_URLS.map(({ source, destination }) => ({
        source,
        destination,
        permanent: true,
      })),
      // Project vanity routes & external landing page shortcuts
      {
        source: "/adhan-ce",
        destination: "https://adhan.bilalahamad.com",
        permanent: true,
      },
      {
        source: "/adhan-ce/:path*",
        destination: "https://adhan.bilalahamad.com",
        permanent: true,
      },
      {
        source: "/adhan",
        destination: "/projects?project=adhan",
        permanent: true,
      },
      {
        source: "/adhan/:path*",
        destination: "/projects?project=adhan",
        permanent: true,
      },
      {
        source: "/warn",
        destination: "/projects?project=warn",
        permanent: true,
      },
      {
        source: "/warn/:path*",
        destination: "/projects?project=warn",
        permanent: true,
      },
      {
        source: "/home-stretch",
        destination: "/projects?project=home-stretch",
        permanent: true,
      },
      {
        source: "/home-stretch/:path*",
        destination: "/projects?project=home-stretch",
        permanent: true,
      },
      {
        source: "/home-stretch-workouts",
        destination: "/projects?project=home-stretch",
        permanent: true,
      },
      {
        source: "/home-stretch-workouts/:path*",
        destination: "/projects?project=home-stretch",
        permanent: true,
      },
      {
        source: "/civics-128",
        destination: "/projects?project=civics-128",
        permanent: true,
      },
      {
        source: "/civics-128/:path*",
        destination: "/projects?project=civics-128",
        permanent: true,
      },
      {
        source: "/civics_128_app",
        destination: "/projects?project=civics-128",
        permanent: true,
      },
      {
        source: "/civics_128_app/:path*",
        destination: "/projects?project=civics-128",
        permanent: true,
      },
      // Direct shareable calendar & booking shortcuts that route visitors
      // to the on-site scheduler on /contact with automatic loading and scrolling
      {
        source: "/book",
        destination: "/contact?book=true",
        permanent: true,
      },
      {
        source: "/book/:path*",
        destination: "/contact?book=true",
        permanent: true,
      },
      {
        source: "/schedule",
        destination: "/contact?book=true",
        permanent: true,
      },
      {
        source: "/schedule/:path*",
        destination: "/contact?book=true",
        permanent: true,
      },
      {
        source: "/calendar",
        destination: "/contact?book=true",
        permanent: true,
      },
      {
        source: "/calendar/:path*",
        destination: "/contact?book=true",
        permanent: true,
      },
    ];
  },

  // Static asset + API caching headers
  async headers() {
    return [
      {
        // Public assets — logo PNGs, PDFs, etc.
        source: "/((?!_next).*\\.(?:png|jpg|jpeg|svg|webp|avif|ico|pdf|woff2?))",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        // The web app manifest is JSON for browsers, not a page. Say so, rather
        // than letting it sit in Search Console as "Crawled - currently not
        // indexed". Must stay crawlable (no robots.txt Disallow) so Google can
        // read this header.
        source: "/manifest.webmanifest",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        // Cached API routes — repos, badges, visitors, project-users
        source: "/api/(repos|badges|visitors|project-users)",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=7200" },
        ],
      },
      {
        // Global Security Headers
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://va.vercel-scripts.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https: blob:; font-src 'self' data:; connect-src 'self' https:; frame-src 'self' https://bilalahamad0.github.io https://home-stretch-workouts.pages.dev https://civics-128-app.pages.dev https://www.youtube.com https://calendar.google.com; frame-ancestors 'self' https://vercel.com https://*.vercel.com; media-src 'self' https: data: blob:;"
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload"
          }
        ]
      },
    ];
  },
};

// Wrap with BotID so the invisible challenge script is proxied same-origin
// (ad-blocker resistant). Pairs with src/instrumentation-client.ts (client init)
// and the checkBotId() guard in /api/contact.
export default withBotId(nextConfig);
