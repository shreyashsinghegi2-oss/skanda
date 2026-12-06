import type { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: ['/', '/api/health'], disallow: ['/api/'], crawlDelay: 10 },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
