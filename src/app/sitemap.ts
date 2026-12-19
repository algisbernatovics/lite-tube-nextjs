import type { MetadataRoute } from 'next';
import { getCanonicalUrl } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const updatedAt = new Date();

  return [
    {
      url: getCanonicalUrl('/'),
      lastModified: updatedAt,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: getCanonicalUrl('/trending'),
      lastModified: updatedAt,
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: getCanonicalUrl('/favorites'),
      lastModified: updatedAt,
      changeFrequency: 'weekly',
      priority: 0.4,
    },
    {
      url: getCanonicalUrl('/about'),
      lastModified: updatedAt,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}
