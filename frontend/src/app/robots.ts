import type { MetadataRoute } from 'next';
import { SITE_URL } from '../data/site';

// Required for metadata routes under output: 'export' in Next 16.
export const dynamic = 'force-static';

// Static export: Next renders this to /robots.txt at build time.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
