import { describe, expect, it } from "vitest";
import { parseEntitlementGateResponse } from "../entitlementGate";

function makeResponse(
  status: number,
  body: unknown,
  options?: { rawText?: boolean }
): Response {
  if (status === 204 || status === 205 || status === 304) {
    return new Response(null, { status });
  }

  if (options?.rawText) {
    return new Response(String(body), {
      status,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("parseEntitlementGateResponse", () => {
  it("returns null for non-gate HTTP status codes", async () => {
    for (const status of [200, 204, 400, 401, 404, 500, 502]) {
      const res = makeResponse(status, { detail: "generic error" });
      await expect(parseEntitlementGateResponse(res)).resolves.toBeNull();
    }
  });

  it("parses 402 payment_required with default billing CTA", async () => {
    const res = makeResponse(402, {
      detail: {
        code: "payment_required",
        message: "Subscription status is 'past_due'. Update payment to continue.",
        org_id: "org_acme",
        plan_tier: "growth",
        subscription_status: "past_due",
      },
    });

    const parsed = await parseEntitlementGateResponse(res);

    expect(parsed).toMatchObject({
      kind: "payment_required",
      status: 402,
      code: "payment_required",
      title: "Billing action required",
      message: "Subscription status is 'past_due'. Update payment to continue.",
      ctaLabel: "Manage Billing",
      ctaHref: "/settings/billing",
      planTier: "growth",
    });
  });

  it("parses 402 subscription_required with dedicated title", async () => {
    const res = makeResponse(402, {
      detail: {
        code: "subscription_required",
        org_id: "org_new",
      },
    });

    const parsed = await parseEntitlementGateResponse(res);

    expect(parsed).toMatchObject({
      kind: "payment_required",
      status: 402,
      code: "subscription_required",
      title: "Active subscription required",
      ctaLabel: "Manage Billing",
      ctaHref: "/settings/billing",
    });
  });

  it("parses 402 quota_exceeded with usage counts and custom upgradeHref", async () => {
    const res = makeResponse(402, {
      detail: {
        code: "quota_exceeded",
        org_id: "org_acme",
        plan_tier: "starter",
        quota_metric: "monthly_rule_checks",
        used: 1000,
        limit: 1000,
      },
    });

    const parsed = await parseEntitlementGateResponse(res, {
      upgradeHref: "/settings/billing?upgrade=growth",
    });

    expect(parsed).toMatchObject({
      kind: "quota_exceeded",
      status: 402,
      code: "quota_exceeded",
      title: "Monthly rule checks limit reached",
      ctaLabel: "Increase Quota / Upgrade",
      ctaHref: "/settings/billing?upgrade=growth",
      quotaMetric: "monthly_rule_checks",
      used: 1000,
      limit: 1000,
    });
    expect(parsed?.message).toContain("1,000/1,000 used");
  });

  it("parses 403 plan_feature_forbidden with formatted feature and tier labels", async () => {
    const res = makeResponse(403, {
      detail: {
        code: "plan_feature_forbidden",
        org_id: "org_acme",
        plan_tier: "starter",
        required_feature: "api_export",
      },
    });

    const parsed = await parseEntitlementGateResponse(res);

    expect(parsed).toMatchObject({
      kind: "plan_feature_forbidden",
      status: 403,
      code: "plan_feature_forbidden",
      title: "Upgrade required for api export",
      ctaLabel: "Upgrade Plan Tier",
      ctaHref: "/settings/billing?tab=plans",
      planTier: "starter",
      requiredFeature: "api_export",
    });
    expect(parsed?.message).toContain("Starter plan");
    expect(parsed?.message).toContain("api export");
  });

  it("handles non-JSON or plain-text 402 responses without throwing", async () => {
    const res = makeResponse(402, "Gateway payment wall", { rawText: true });

    const parsed = await parseEntitlementGateResponse(res, {
      billingHref: "/billing/portal",
    });

    expect(parsed).toMatchObject({
      kind: "payment_required",
      status: 402,
      code: "payment_required",
      message: "Gateway payment wall",
      ctaHref: "/billing/portal",
    });
  });
});
