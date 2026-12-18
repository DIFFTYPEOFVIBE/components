export type EntitlementGateKind =
  | "payment_required"
  | "quota_exceeded"
  | "plan_feature_forbidden";

export interface EntitlementGateDetail {
  code?: string;
  message?: string;
  org_id?: string;
  plan_tier?: string;
  subscription_status?: string;
  required_feature?: string;
  feature?: string;
  quota_metric?: string;
  used?: number;
  limit?: number;
}

export interface EntitlementGateErrorState {
  kind: EntitlementGateKind;
  status: 402 | 403;
  code: string;
  title: string;
  message: string;
  ctaLabel: string;
  ctaHref: string;
  planTier?: string;
  requiredFeature?: string;
  quotaMetric?: string;
  used?: number;
  limit?: number;
  rawDetail?: EntitlementGateDetail | string;
}

function formatIdentifier(value?: string): string {
  if (!value) return "this feature";
  return value.replace(/[_-]+/g, " ").trim();
}

/**
 * Parses a 402 or 403 FastAPI entitlement response into a structured UI state.
 * Returns `null` when the response is not an entitlement gate error.
 */
export async function parseEntitlementGateResponse(
  response: Response,
  options?: {
    billingHref?: string;
    upgradeHref?: string;
  }
): Promise<EntitlementGateErrorState | null> {
  if (response.status !== 402 && response.status !== 403) {
    return null;
  }

  const billingHref = options?.billingHref ?? "/settings/billing";
  const upgradeHref = options?.upgradeHref ?? "/settings/billing?tab=plans";

  let detail: EntitlementGateDetail | string | undefined;
  try {
    const text = await response.text();
    try {
      const json = JSON.parse(text);
      detail = (json && typeof json === "object" && "detail" in json
        ? json.detail
        : json) as EntitlementGateDetail | string;
    } catch {
      detail = text.trim() || undefined;
    }
  } catch {
    detail = undefined;
  }

  const detailObj: EntitlementGateDetail =
    detail && typeof detail === "object" ? detail : {};
  const fallbackMessage =
    typeof detail === "string" && detail.trim().length > 0
      ? detail.trim()
      : detailObj.message;

  const rawCode = (detailObj.code ?? "").trim().toLowerCase();

  // 403 -> Feature locked to a higher plan tier
  if (response.status === 403 || rawCode === "plan_feature_forbidden") {
    const featureName = detailObj.required_feature || detailObj.feature;
    const featureLabel = formatIdentifier(featureName);
    const tierLabel = detailObj.plan_tier
      ? detailObj.plan_tier.charAt(0).toUpperCase() + detailObj.plan_tier.slice(1)
      : "current";

    return {
      kind: "plan_feature_forbidden",
      status: 403,
      code: rawCode || "plan_feature_forbidden",
      title: `Upgrade required for ${featureLabel}`,
      message:
        fallbackMessage ||
        `Your ${tierLabel} plan does not include ${featureLabel}. Upgrade your subscription tier to unlock access.`,
      ctaLabel: "Upgrade Plan Tier",
      ctaHref: upgradeHref,
      planTier: detailObj.plan_tier,
      requiredFeature: featureName,
      rawDetail: detail,
    };
  }

  // 402 with quota_exceeded -> Usage limit reached for current period/plan
  if (rawCode === "quota_exceeded") {
    const metricLabel = formatIdentifier(detailObj.quota_metric);
    const usageText =
      typeof detailObj.used === "number" && typeof detailObj.limit === "number"
        ? ` (${detailObj.used.toLocaleString()}/${detailObj.limit.toLocaleString()} used)`
        : "";

    return {
      kind: "quota_exceeded",
      status: 402,
      code: "quota_exceeded",
      title: `${metricLabel.charAt(0).toUpperCase() + metricLabel.slice(1)} limit reached`,
      message:
        fallbackMessage ||
        `You have reached your ${metricLabel} quota${usageText}. Increase your plan limit or upgrade tiers to continue.`,
      ctaLabel: "Increase Quota / Upgrade",
      ctaHref: upgradeHref,
      planTier: detailObj.plan_tier,
      quotaMetric: detailObj.quota_metric,
      used: detailObj.used,
      limit: detailObj.limit,
      rawDetail: detail,
    };
  }

  // Default 402 -> Missing, past_due, canceled, or expired subscription
  const code = rawCode || "payment_required";
  return {
    kind: "payment_required",
    status: 402,
    code,
    title:
      code === "subscription_required"
        ? "Active subscription required"
        : "Billing action required",
    message:
      fallbackMessage ||
      "Your subscription is inactive or past due. Update your billing details to continue using compliance automation.",
    ctaLabel: "Manage Billing",
    ctaHref: billingHref,
    planTier: detailObj.plan_tier,
    rawDetail: detail,
  };
}
