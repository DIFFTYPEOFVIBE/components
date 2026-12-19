import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://globaltaxnexus.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/pricing',
          '/solutions',
          '/signup',
          '/login',
          '/privacy',
          '/terms',
          '/dpa',
          '/cookies',
          '/reports',
          '/llms.txt',
          '/llms-full.txt',
          '/BingSiteAuth.xml',
        ],
        disallow: ['/dashboard/', '/settings/', '/onboarding/', '/api/'],
      },
      {
        userAgent: ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended', 'Applebot'],
        allow: [
          '/',
          '/pricing',
          '/solutions',
          '/llms.txt',
          '/llms-full.txt',
        ],
        disallow: ['/dashboard/', '/settings/', '/onboarding/', '/api/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

