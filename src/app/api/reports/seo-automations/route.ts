import { type NextRequest } from 'next/server';
import { SEO_AUTOMATIONS_PDF_BASE64 } from '@/app/reports/pdfData';

export async function GET(request: NextRequest) {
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
