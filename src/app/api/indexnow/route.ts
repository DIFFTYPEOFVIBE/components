import { NextRequest, NextResponse } from 'next/server';
import {
  submitSuperClusterToIndexNow,
  submitAllSuperClustersToIndexNow,
  submitUrlsToIndexNow,
} from '@/lib/indexnow';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const cluster = searchParams.get('cluster');

  if (!cluster || cluster === 'all') {
    const result = await submitAllSuperClustersToIndexNow();
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  }

  const result = await submitSuperClusterToIndexNow(cluster);
  return NextResponse.json(result, { status: result.success ? 200 : (result.status || 500) });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const { cluster, urls } = body;

    if (urls && Array.isArray(urls)) {
      const result = await submitUrlsToIndexNow(urls);
      return NextResponse.json(result, { status: result.success ? 200 : 500 });
    }

    if (cluster && cluster !== 'all') {
      const result = await submitSuperClusterToIndexNow(cluster);
      return NextResponse.json(result, { status: result.success ? 200 : (result.status || 500) });
    }

    const result = await submitAllSuperClustersToIndexNow();
    return NextResponse.json(result, { status: result.success ? 200 : 500 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to process IndexNow submission' },
      { status: 500 }
    );
  }
}
