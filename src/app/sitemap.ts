import type { MetadataRoute } from 'next';
import { getHallOfFameOwners } from '@/lib/db';
import { SITE_URL } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1,
    },
    {
      url: `${SITE_URL}/hall-of-fame`,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/takeover`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/rules`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
  ];

  try {
    const { owners } = getHallOfFameOwners('recent', 100, 0);
    const ownerRoutes: MetadataRoute.Sitemap = owners.map((o) => ({
      url: `${SITE_URL}/owner/${o.case_number}`,
      lastModified: new Date(o.ended_at || o.started_at || o.created_at),
      changeFrequency: 'weekly',
      priority: 0.6,
    }));
    return [...staticRoutes, ...ownerRoutes];
  } catch {
    return staticRoutes;
  }
}
