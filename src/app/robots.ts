import type { MetadataRoute } from 'next';

export const dynamic = 'force-static'; // written once at build time (static export)
import { site } from '@/data/site';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/' }, sitemap: `${site.url}/sitemap.xml` };
}
