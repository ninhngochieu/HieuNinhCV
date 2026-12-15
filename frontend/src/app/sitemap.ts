import type { MetadataRoute } from 'next';
import { SITE_URL } from '../data/site';

// Required for metadata routes under output: 'export' in Next 16.
export const dynamic = 'force-static';

// Single-page site: the sitemap contains exactly the canonical URL.
// Static export: Next renders this to /sitemap.xml at build time.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
  ];
}
