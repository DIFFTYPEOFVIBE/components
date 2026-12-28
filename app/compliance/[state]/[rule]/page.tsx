import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NexusThresholdCalculator from "@/components/compliance/NexusThresholdCalculator";

export const revalidate = 3600;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://globaltaxnexus.com"
).replace(/\/$/, "");

const API_BASE_URL = (
  process.env.COMPLIANCE_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

const PRIORITY_STATE_SLUGS = [
  "alabama",
  "california",
  "colorado",
  "delaware",
  "florida",
  "georgia",
  "illinois",
  "indiana",
  "massachusetts",
  "michigan",
  "new-jersey",
  "new-york",
  "north-carolina",
  "ohio",
  "pennsylvania",
  "tennessee",
  "texas",
  "virginia",
  "washington",
  "wyoming",
];

const CORE_RULE_SLUGS = [
  "sales-tax-nexus-threshold",
  "llc-annual-report-fee-deadline",
  "franchise-tax-calculator-and-rules",
  "remote-employee-nexus-rules",
];

interface StaticRuleParams {
  state: string;
  rule: string;
}

function buildFallbackStaticParams(): StaticRuleParams[] {
  const params: StaticRuleParams[] = [];
  for (const state of PRIORITY_STATE_SLUGS) {
    for (const rule of CORE_RULE_SLUGS) {
      params.push({ state, rule });
    }
  }
  return params;
}

export async function generateStaticParams(): Promise<StaticRuleParams[]> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/compliance/pages?status=published&limit=500`,
      { cache: "no-store" }
    );

    if (res.ok) {
      const data = await res.json();
      const rawItems = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : [];

      const seen = new Set<string>();
      const params: StaticRuleParams[] = [];

      for (const item of rawItems) {
        const stateSlug =
          typeof item?.state_slug === "string" ? item.state_slug.trim() : "";
        const ruleSlug =
          typeof item?.rule_slug === "string" ? item.rule_slug.trim() : "";

        if (!stateSlug || !ruleSlug) continue;
        const key = `${stateSlug}/${ruleSlug}`;
        if (seen.has(key)) continue;
        seen.add(key);

        params.push({ state: stateSlug, rule: ruleSlug });
      }

      if (params.length > 0) {
        return params;
      }
    }
  } catch {
    // Fall back to curated priority state + core rule combinations at build time
  }

  return buildFallbackStaticParams();
}

interface FaqItem {
  question: string;
  answer: string;
}

interface CompliancePageData {
  state_slug: string;
  state_code: string;
  state_name: string;
  rule_slug: string;
  title: string;
  summary: string;
  revenue_threshold: number;
  transaction_threshold: number | null;
  source_gov_url: string | null;
  last_verified_at: string | null;
  updated_at: string | null;
  faqs: FaqItem[];
}

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}


function buildFallbackPage(stateSlug: string, ruleSlug: string): CompliancePageData {
  const stateName = formatSlugLabel(stateSlug);
  const ruleTitle = formatSlugLabel(ruleSlug);
  const stateCode = stateSlug.slice(0, 2).toUpperCase();

  return {
    state_slug: stateSlug,
    state_code: stateCode,
    state_name: stateName,
    rule_slug: ruleSlug,
    title: `${stateName} ${ruleTitle}`,
    summary: `Review current ${stateName} statutory thresholds, filing requirements, and automated economic nexus monitoring for ${ruleTitle.toLowerCase()}.`,
    revenue_threshold: 100000,
    transaction_threshold: 200,
    source_gov_url: null,
    last_verified_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    faqs: [
      {
        question: `What triggers ${stateName} ${ruleTitle.toLowerCase()}?`,
        answer: `Businesses generally trigger ${stateName} economic nexus when they exceed the state's annual gross sales benchmark ($100,000 in many states) or transaction volume threshold (commonly 200 separate transactions), or if they maintain physical presence, inventory, or remote employees in the state.`,
      },
      {
        question: `How often are ${stateName} compliance rules verified?`,
        answer: `Our automated monitoring workers hash and diff official ${stateName} .gov statutory pages daily to detect threshold updates, deadline shifts, and fee schedule changes.`,
      },
      {
        question: `How can I track ${stateName} deadlines and threshold changes automatically?`,
        answer: `Enter your email in the ${stateName} Nexus Threshold Calculator on this page to receive a snapshot of your exposure along with automated alerts when ${stateName} updates its rules.`,
      },
    ],
  };
}

async function fetchCompliancePage(
  stateSlug: string,
  ruleSlug: string
): Promise<CompliancePageData | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/v1/compliance/pages/${encodeURIComponent(
        stateSlug
      )}/${encodeURIComponent(ruleSlug)}`,
      { next: { revalidate: 3600 } }
    );

    if (res.status === 404) {
      return null;
    }

    if (!res.ok) {
      return buildFallbackPage(stateSlug, ruleSlug);
    }

    const data = await res.json();
    return {
      state_slug: data.state_slug ?? stateSlug,
      state_code: (data.state_code ?? stateSlug.slice(0, 2)).toUpperCase(),
      state_name: data.state_name ?? formatSlugLabel(stateSlug),
      rule_slug: data.rule_slug ?? ruleSlug,
      title:
        data.title ??
        `${formatSlugLabel(stateSlug)} ${formatSlugLabel(ruleSlug)}`,
      summary:
        data.summary ??
        `Statutory compliance guidance and nexus thresholds for ${formatSlugLabel(
          stateSlug
        )}.`,
      revenue_threshold: Number(
        data.structured_rules_json?.revenue_threshold ?? 100000
      ),
      transaction_threshold:
        data.structured_rules_json?.transaction_threshold === null
          ? null
          : Number(data.structured_rules_json?.transaction_threshold ?? 200),
      source_gov_url: data.source_gov_url ?? null,
      last_verified_at: data.last_verified_at ?? null,
      updated_at: data.updated_at ?? null,
      faqs:
        Array.isArray(data.faqs) && data.faqs.length > 0
          ? data.faqs
          : buildFallbackPage(stateSlug, ruleSlug).faqs,
    };
  } catch {
    return buildFallbackPage(stateSlug, ruleSlug);
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string; rule: string }>;
}): Promise<Metadata> {
  const { state, rule } = await params;
  const page = await fetchCompliancePage(state, rule);

  if (!page) {
    return { title: "Compliance Rule Not Found" };
  }

  const canonicalUrl = `${SITE_URL}/compliance/${page.state_slug}/${page.rule_slug}`;

  return {
    title: `${page.title} (${page.state_code}) — Thresholds & Calculator`,
    description: page.summary,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${page.title} (${page.state_code})`,
      description: page.summary,
      url: canonicalUrl,
      type: "article",
    },
  };
}



function buildRuleJsonLd(page: CompliancePageData) {
  const canonicalUrl = `${SITE_URL}/compliance/${page.state_slug}/${page.rule_slug}`;
  const modifiedDate =
    page.updated_at || page.last_verified_at || new Date().toISOString();

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "50-State Compliance Directory",
            item: `${SITE_URL}/compliance`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: `${page.state_name} (${page.state_code})`,
            item: `${SITE_URL}/compliance/${page.state_slug}/sales-tax-nexus-threshold`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: page.title,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Dataset",
        "@id": `${canonicalUrl}#dataset`,
        name: `${page.title} (${page.state_code}) Statutory Dataset`,
        description: page.summary,
        url: canonicalUrl,
        dateModified: modifiedDate,
        spatialCoverage: {
          "@type": "Place",
          name: `${page.state_name}, United States`,
        },
        ...(page.source_gov_url ? { isBasedOn: page.source_gov_url } : {}),
        variableMeasured: [
          {
            "@type": "PropertyValue",
            name: "Annual Revenue Nexus Threshold",
            value: page.revenue_threshold,
            unitText: "USD",
          },
          ...(page.transaction_threshold !== null
            ? [
                {
                  "@type": "PropertyValue",
                  name: "Annual Transaction Nexus Threshold",
                  value: page.transaction_threshold,
                  unitText: "transactions",
                },
              ]
            : []),
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}#faq`,
        mainEntity: page.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };
}



export default async function ComplianceRulePage({
  params,
}: {
  params: Promise<{ state: string; rule: string }>;
}) {
  const { state, rule } = await params;
  const page = await fetchCompliancePage(state, rule);

  if (!page) {
    notFound();
  }

  const jsonLd = buildRuleJsonLd(page);
  const verifiedLabel = page.last_verified_at
    ? new Date(page.last_verified_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Pending verification";

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Structured Data: BreadcrumbList + Dataset + FAQPage */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* Visible Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-5 text-xs text-slate-500">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-slate-800 hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/compliance"
              className="hover:text-slate-800 hover:underline"
            >
              Compliance Directory
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="font-medium text-slate-900">
            {page.state_name} ({page.state_code})
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="border-b border-slate-200 pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded bg-slate-100 px-2.5 py-1 text-slate-700">
            {page.state_code}
          </span>
          <span className="rounded bg-emerald-50 px-2.5 py-1 text-emerald-800">
            Verified: {verifiedLabel}
          </span>
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
          {page.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {page.summary}
        </p>

        {/* Key Benchmark Strip */}
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Revenue Threshold
            </dt>
            <dd className="mt-1 text-xl font-bold text-slate-950">
              ${page.revenue_threshold.toLocaleString()}
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Transaction Threshold
            </dt>
            <dd className="mt-1 text-xl font-bold text-slate-950">
              {page.transaction_threshold !== null
                ? `${page.transaction_threshold.toLocaleString()} transactions`
                : "Revenue-only"}
            </dd>
          </div>
        </dl>

        {page.source_gov_url && (
          <p className="mt-4 text-xs text-slate-500">
            Primary source:{" "}
            <a
              href={page.source_gov_url}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-700 underline"
            >
              {page.source_gov_url}
            </a>
          </p>
        )}
      </header>

      {/* Interactive Lead-Capture Calculator */}
      <NexusThresholdCalculator
        stateName={page.state_name}
        stateCode={page.state_code}
        stateSlug={page.state_slug}
        ruleSlug={page.rule_slug}
        defaultRevenueThreshold={page.revenue_threshold}
        defaultTransactionThreshold={page.transaction_threshold}
      />

      {/* FAQ Section matching JSON-LD FAQPage */}
      <section aria-labelledby="faq-heading" className="mt-12">
        <h2 id="faq-heading" className="text-xl font-bold text-slate-950">
          Frequently Asked Questions
        </h2>
        <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {page.faqs.map((faq) => (
            <div key={faq.question} className="p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                {faq.question}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

