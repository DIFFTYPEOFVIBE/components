import { SUPER_CLUSTERS } from './seo-clusters';

export const DEFAULT_INDEXNOW_KEY = '4a8f9c2d1b7e4f3a8c5e9b1d3f7a2c4e';

export interface IndexNowPayload {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
}

export interface IndexNowResult {
  success: boolean;
  status: number;
  message: string;
  submittedCount: number;
  endpoints: { endpoint: string; status: number }[];
}

/**
 * Submits an array of URLs to the IndexNow protocol (supported by Bing, Yandex, Seznam, Naver, etc.)
 * IndexNow automatically disseminates updates across participating search engines.
 */
export async function submitUrlsToIndexNow(
  urls: string[],
  options?: { key?: string; host?: string }
): Promise<IndexNowResult> {
  if (!urls || urls.length === 0) {
    return {
      success: false,
      status: 400,
      message: 'No URLs provided for submission',
      submittedCount: 0,
      endpoints: [],
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://churnintercept.com';
  let defaultHost = 'churnintercept.com';
  try {
    defaultHost = new URL(siteUrl).host;
  } catch {
    defaultHost = 'churnintercept.com';
  }

  const host = options?.host || defaultHost;
  const key = options?.key || process.env.INDEXNOW_KEY || DEFAULT_INDEXNOW_KEY;
  const keyLocation = `https://${host}/${key}.txt`;

  // Cap at 10,000 URLs per IndexNow specification
  const cappedUrls = urls.slice(0, 10000);

  const payload: IndexNowPayload = {
    host,
    key,
    keyLocation,
    urlList: cappedUrls,
  };

  const endpoints = [
    'https://api.indexnow.org/indexnow',
    'https://www.bing.com/indexnow',
  ];

  const results: { endpoint: string; status: number }[] = [];
  let atLeastOneSuccess = false;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
      });

      results.push({ endpoint, status: response.status });
      // IndexNow returns 200 (OK) or 202 (Accepted) on success
      if (response.status === 200 || response.status === 202) {
        atLeastOneSuccess = true;
      }
    } catch (error) {
      results.push({ endpoint, status: 500 });
    }
  }

  return {
    success: atLeastOneSuccess,
    status: atLeastOneSuccess ? 200 : results[0]?.status || 500,
    message: atLeastOneSuccess
      ? `Successfully submitted ${cappedUrls.length} URLs to IndexNow`
      : 'Failed to submit URLs to IndexNow endpoints',
    submittedCount: cappedUrls.length,
    endpoints: results,
  };
}

/**
 * Submits a specific localized Super Cluster (hub + 36 spokes = 37 pages) to IndexNow
 */
export async function submitSuperClusterToIndexNow(
  clusterId: string,
  options?: { baseUrl?: string }
): Promise<IndexNowResult> {
  const cluster = SUPER_CLUSTERS[clusterId.toLowerCase()];
  if (!cluster) {
    return {
      success: false,
      status: 404,
      message: `Cluster "${clusterId}" not found in SUPER_CLUSTERS`,
      submittedCount: 0,
      endpoints: [],
    };
  }

  const baseUrl = options?.baseUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://churnintercept.com';
  const urls: string[] = [
    `${baseUrl}/solutions/${cluster.id}`,
    ...Object.values(cluster.spokes).map(
      (spoke) => `${baseUrl}/solutions/${cluster.id}/${spoke.slug}`
    ),
  ];

  return submitUrlsToIndexNow(urls);
}

/**
 * Submits all registered Super Clusters and spokes across the entire programmatic engine
 */
export async function submitAllSuperClustersToIndexNow(
  options?: { baseUrl?: string }
): Promise<IndexNowResult> {
  const baseUrl = options?.baseUrl || process.env.NEXT_PUBLIC_SITE_URL || 'https://churnintercept.com';
  const allUrls: string[] = [];

  for (const cluster of Object.values(SUPER_CLUSTERS)) {
    allUrls.push(`${baseUrl}/solutions/${cluster.id}`);
    for (const spoke of Object.values(cluster.spokes)) {
      allUrls.push(`${baseUrl}/solutions/${cluster.id}/${spoke.slug}`);
    }
  }

  return submitUrlsToIndexNow(allUrls);
}
