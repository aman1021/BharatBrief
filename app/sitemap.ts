import type { MetadataRoute } from 'next';
import { CATEGORIES } from '@/lib/news';
export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://bharat-brief.vercel.app';
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'hourly', priority: 1 },
    ...CATEGORIES.map(c => ({ url: `${base}/category/${c.slug}`, lastModified: new Date(), changeFrequency: 'hourly' as const, priority: 0.7 })),
    ...['about','editorial-policy','privacy','contact'].map(path => ({ url: `${base}/${path}`, lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.3 })),
  ];
}
