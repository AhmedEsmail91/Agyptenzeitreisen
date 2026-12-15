import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/**
 * Security headers applied to every response.
 * `Content-Security-Policy` is intentionally omitted here: Next.js injects inline
 * bootstrap scripts, so a strict CSP needs per-request nonces. The remaining headers
 * are the ones that can be set safely and statically.
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Mongoose is a server-only dependency; keep it out of the bundler's module graph.
  serverExternalPackages: ['mongoose'],

  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },

  /*
   * Arabic was retired as a public language in the German relaunch. Old Arabic URLs
   * (bookmarks, search results, shared links) are sent permanently to the German
   * equivalent rather than to a 404. The German paths are localized, so each route
   * is mapped explicitly; anything else lands on the German homepage.
   */
  async redirects() {
    return [
      // German moved from /de/... to the root: keep every indexed /de URL working.
      { source: '/de', destination: '/', permanent: true },
      { source: '/de/:path*', destination: '/:path*', permanent: true },

      // The retired Arabic site, straight to the German pages (one hop, not two).
      { source: '/ar', destination: '/', permanent: true },
      { source: '/ar/trips', destination: '/reisen', permanent: true },
      { source: '/ar/trips/:slug', destination: '/reisen/:slug', permanent: true },
      { source: '/ar/previous-trips', destination: '/vergangene-reisen', permanent: true },
      { source: '/ar/about', destination: '/ueber-uns', permanent: true },
      { source: '/ar/contact', destination: '/kontakt', permanent: true },
      { source: '/ar/:path*', destination: '/', permanent: true },
    ];
  },

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default withNextIntl(nextConfig);
