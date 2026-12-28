import type { MetadataRoute } from 'next';

export const dynamic = 'force-static'; // written once at build time (static export)
import { projects, site } from '@/data/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/work/', '/studio/', '/contact/', ...projects.map((p) => `/work/${p.slug}/`)].map((path) => ({ url: `${site.url}${path}` }));
}
