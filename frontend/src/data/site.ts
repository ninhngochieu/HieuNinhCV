// Single source of truth for site-wide SEO constants (RULES.md §6).
// layout.tsx (metadata), robots.ts, sitemap.ts and the JSON-LD in page.tsx
// all derive from here — never hardcode the URL/title/description again.
export const SITE_URL = 'https://www.ninhngochieu.site';
export const SITE_NAME = 'Hieu Ninh';
export const SITE_TITLE = 'Hieu Ninh | .NET Developer Portfolio';
export const SITE_DESCRIPTION =
  'Portfolio of Hieu Ninh — .NET Developer. Built with Next.js, content served from local structured JSON (no backend).';
