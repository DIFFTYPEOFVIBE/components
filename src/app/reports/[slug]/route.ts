import { type NextRequest } from 'next/server';
import { SEO_AUTOMATIONS_PDF_BASE64, ALL_AUTOMATIONS_PDF_BASE64 } from '../pdfData';

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const slug = params.slug?.toLowerCase() || '';

  if (
    slug === 'churn_intercept_all_github_automations.pdf' ||
    slug === 'all-automations.pdf' ||
    slug === 'all-automations' ||
    (slug.includes('all') && slug.endsWith('.pdf'))
  ) {
    const pdfBuffer = Buffer.from(ALL_AUTOMATIONS_PDF_BASE64, 'base64');
    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="churn_intercept_all_github_automations.pdf"',
        'Content-Length': pdfBuffer.length.toString(),
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
      },
    });
  }

  if (
    slug === 'churn_intercept_seo_github_automations.pdf' ||
    slug === 'seo-automations.pdf' ||
    slug === 'seo-automations' ||
    (slug.includes('seo') && slug.endsWith('.pdf'))
  ) {
    const pdfBuffer = Buffer.from(SEO_AUTOMATIONS_PDF_BASE64, 'base64');
    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="churn_intercept_seo_github_automations.pdf"',
        'Content-Length': pdfBuffer.length.toString(),
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
      },
    });
  }

  return new Response('Report not found', { status: 404 });
}

