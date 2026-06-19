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
      url: getCanonicalUrl('/watch'),
      lastModified: updatedAt,
      changeFrequency: 'weekly',
      priority: 0.6,
    },
    {
      url: getCanonicalUrl('/favorites'),
      lastModified: updatedAt,
      changeFrequency: 'weekly',
      priority: 0.4,
    },
  ];
}
