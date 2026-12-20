import { MetadataRoute } from 'next';
import { US_JURISDICTIONS } from '@/lib/jurisdictions';
import { SAAS_TAXABILITY_RULES } from '@/lib/saasTaxability';
import { INTERNATIONAL_REGIMES } from '@/lib/internationalRegimes';
import { PLATFORM_GUIDES } from '@/lib/platforms';
import { STATE_PERMIT_GUIDES } from '@/lib/permits';
import { TRADE_CORRIDORS } from '@/lib/crossBorderCorridors';
import { STATE_TAX_RATES_ALL } from '@/lib/rates';
import { DECISION_ENGINE_DATA } from '@/lib/decisionEngine';
import { INDUSTRY_GUIDES } from '@/lib/industries';
import { COMPETITORS } from '@/lib/competitors';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://globaltaxnexus.com';

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/audit`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/rates`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/do-i-need-to-collect`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/industries`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/compare`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.95,
    },
    {
      url: `${baseUrl}/jurisdictions`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/saas-taxability`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/permits`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/international`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/cross-border`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/platforms`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/settings/billing`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  const stateRoutes: MetadataRoute.Sitemap = US_JURISDICTIONS.map((j) => ({
    url: `${baseUrl}/jurisdictions/${j.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const permitRoutes: MetadataRoute.Sitemap = STATE_PERMIT_GUIDES.map((p) => ({
    url: `${baseUrl}/permits/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const saasRoutes: MetadataRoute.Sitemap = SAAS_TAXABILITY_RULES.map((r) => ({
    url: `${baseUrl}/saas-taxability/${r.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const internationalRoutes: MetadataRoute.Sitemap = INTERNATIONAL_REGIMES.map((r) => ({
    url: `${baseUrl}/international/${r.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const corridorRoutes: MetadataRoute.Sitemap = TRADE_CORRIDORS.map((c) => ({
    url: `${baseUrl}/cross-border/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const platformRoutes: MetadataRoute.Sitemap = PLATFORM_GUIDES.map((p) => ({
    url: `${baseUrl}/platforms/${p.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const rateRoutes: MetadataRoute.Sitemap = STATE_TAX_RATES_ALL.map((r) => ({
    url: `${baseUrl}/rates/${r.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const decisionRoutes: MetadataRoute.Sitemap = DECISION_ENGINE_DATA.map((d) => ({
    url: `${baseUrl}/do-i-need-to-collect/${d.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const industryRoutes: MetadataRoute.Sitemap = INDUSTRY_GUIDES.map((i) => ({
    url: `${baseUrl}/industries/${i.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const competitorRoutes: MetadataRoute.Sitemap = COMPETITORS.map((c) => ({
    url: `${baseUrl}/compare/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [
    ...staticRoutes,
    ...stateRoutes,
    ...permitRoutes,
    ...saasRoutes,
    ...internationalRoutes,
    ...corridorRoutes,
    ...platformRoutes,
    ...rateRoutes,
    ...decisionRoutes,
    ...industryRoutes,
    ...competitorRoutes,
  ];
}






