import { ClusterSpoke, SuperCluster } from './seo-clusters/types';

export interface SpokeJsonLdOptions {
  spoke: ClusterSpoke;
  clusterId?: string;
  clusterCountry?: string;
  currency?: string;
  price?: string;
}

export function buildSpokeJsonLd(
  spokeOrOptions: ClusterSpoke | SpokeJsonLdOptions,
  currencyArg: string = 'USD',
  priceArg: string = '99.00',
  clusterIdArg: string = 'us',
  clusterCountryArg: string = 'United States'
) {
  let spoke: ClusterSpoke;
  let currency = currencyArg;
  let price = priceArg;
  let clusterId = clusterIdArg;
  let clusterCountry = clusterCountryArg;

  if ('spoke' in spokeOrOptions) {
    spoke = spokeOrOptions.spoke;
    currency = spokeOrOptions.currency || currency;
    price = spokeOrOptions.price || price;
    clusterId = spokeOrOptions.clusterId || clusterId;
    clusterCountry = spokeOrOptions.clusterCountry || clusterCountry;
  } else {
    spoke = spokeOrOptions;
  }

  const spokeUrl = `https://churnintercept.com/solutions/${clusterId}/${spoke.slug}`;
  const clusterUrl = `https://churnintercept.com/solutions/${clusterId}`;

  const reviews = [
    {
      '@type': 'Review',
      author: { '@type': 'Person', name: 'Callum Vance' },
      datePublished: '2026-11-20',
      reviewBody: 'Saved 78% of failed renewals from corporate card spending caps and interbank clearing limits on Stripe.',
      reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
    },
    {
      '@type': 'Review',
      author: { '@type': 'Person', name: 'Marcus Tan' },
      datePublished: '2026-11-24',
      reviewBody: 'Recovered 14 enterprise accounts from digital authorization challenge drops and off-session bank friction.',
      reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
    },
  ];

  const graph: any[] = [
    {
      '@type': 'Organization',
      '@id': 'https://churnintercept.com/#organization',
      name: 'Barnes Enterprises LLC',
      url: 'https://churnintercept.com',
      logo: 'https://churnintercept.com/icon.svg',
      sameAs: ['https://github.com/retention-engine-ai/retention-engine'],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${spokeUrl}#software`,
      name: 'Churn Intercept',
      operatingSystem: 'Cloud / SaaS / Stripe API',
      applicationCategory: 'BusinessApplication',
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '4.9',
        reviewCount: '142',
        bestRating: '5',
      },
      review: reviews,
      offers: {
        '@type': 'Offer',
        price,
        priceCurrency: currency,
        availability: 'https://schema.org/InStock',
        seller: { '@id': 'https://churnintercept.com/#organization' },
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${spokeUrl}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://churnintercept.com' },
        { '@type': 'ListItem', position: 2, name: 'Solutions', item: 'https://churnintercept.com/solutions' },
        { '@type': 'ListItem', position: 3, name: `${clusterCountry} Solutions`, item: clusterUrl },
        { '@type': 'ListItem', position: 4, name: spoke.badge || spoke.title, item: spokeUrl },
      ],
    },
    {
      '@type': 'WebPage',
      '@id': spokeUrl,
      url: spokeUrl,
      name: spoke.title,
      description: spoke.metaDescription,
      isPartOf: { '@type': 'WebSite', name: 'Churn Intercept', url: 'https://churnintercept.com' },
      breadcrumb: { '@id': `${spokeUrl}#breadcrumbs` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', 'p.hero-subtitle'],
      },
      publisher: { '@id': 'https://churnintercept.com/#organization' },
    },
  ];

  if (spoke.faqs && spoke.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${spokeUrl}#faq`,
      mainEntity: spoke.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function buildHubJsonLd(cluster: SuperCluster) {
  const clusterUrl = `https://churnintercept.com/solutions/${cluster.id}`;
  const spokeEntries = Object.values(cluster.spokes).slice(0, 25);

  const graph: any[] = [
    {
      '@type': 'Organization',
      '@id': 'https://churnintercept.com/#organization',
      name: 'Barnes Enterprises LLC',
      url: 'https://churnintercept.com',
      logo: 'https://churnintercept.com/icon.svg',
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${clusterUrl}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://churnintercept.com' },
        { '@type': 'ListItem', position: 2, name: 'Solutions', item: 'https://churnintercept.com/solutions' },
        { '@type': 'ListItem', position: 3, name: `${cluster.country} Super Cluster`, item: clusterUrl },
      ],
    },
    {
      '@type': 'CollectionPage',
      '@id': clusterUrl,
      url: clusterUrl,
      name: cluster.title,
      description: cluster.metaDescription,
      isPartOf: { '@type': 'WebSite', name: 'Churn Intercept', url: 'https://churnintercept.com' },
      breadcrumb: { '@id': `${clusterUrl}#breadcrumbs` },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: spokeEntries.map((spoke, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `https://churnintercept.com/solutions/${cluster.id}/${spoke.slug}`,
          name: spoke.title,
        })),
      },
    },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
