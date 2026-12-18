import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

interface RuleTarget {
  state?: string;
  state_slug?: string;
  rule?: string;
  rule_slug?: string;
  url_path?: string;
}

interface RevalidatePayload {
  secret?: string;
  pages?: RuleTarget[];
  paths?: string[];
  revalidate_all_rules?: boolean;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function timingSafeEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function sanitizeSlug(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  return SLUG_RE.test(normalized) ? normalized : null;
}

function normalizeCompliancePath(rawPath: string): string | null {
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith("/compliance")) return null;
  // Strip query/hash fragments and collapse duplicate slashes
  const clean = trimmed.split(/[?#]/)[0].replace(/\/{2,}/g, "/");
  return clean.length <= 1024 ? clean : null;
}

export async function POST(request: NextRequest) {
  const configuredSecret = process.env.REVALIDATE_SECRET;
  if (!configuredSecret) {
    return NextResponse.json(
      { error: "REVALIDATE_SECRET is not configured on the server." },
      { status: 500 }
    );
  }

  let body: RevalidatePayload = {};
  try {
    body = (await request.json()) as RevalidatePayload;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const providedSecret =
    request.headers.get("x-revalidate-secret")?.trim() ||
    extractBearerToken(request) ||
    (typeof body.secret === "string" ? body.secret.trim() : "");

  if (!providedSecret || !timingSafeEquals(providedSecret, configuredSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const revalidatedPaths = new Set<string>();

  // Always refresh the 50-state directory and XML sitemap
  revalidatePath("/compliance", "page");
  revalidatedPaths.add("/compliance");

  revalidatePath("/sitemap.xml", "page");
  revalidatedPaths.add("/sitemap.xml");

  // Revalidate specific [state]/[rule] pages passed in `pages`
  if (Array.isArray(body.pages)) {
    for (const item of body.pages) {
      if (!item || typeof item !== "object") continue;

      if (typeof item.url_path === "string") {
        const normalized = normalizeCompliancePath(item.url_path);
        if (normalized && !revalidatedPaths.has(normalized)) {
          revalidatePath(normalized, "page");
          revalidatedPaths.add(normalized);
        }
        continue;
      }

      const stateSlug = sanitizeSlug(item.state_slug ?? item.state);
      const ruleSlug = sanitizeSlug(item.rule_slug ?? item.rule);
      if (stateSlug && ruleSlug) {
        const targetPath = `/compliance/${stateSlug}/${ruleSlug}`;
        if (!revalidatedPaths.has(targetPath)) {
          revalidatePath(targetPath, "page");
          revalidatedPaths.add(targetPath);
        }
      }
    }
  }

  // Revalidate any explicit `/compliance/...` paths passed in `paths`
  if (Array.isArray(body.paths)) {
    for (const rawPath of body.paths) {
      if (typeof rawPath !== "string") continue;
      const normalized = normalizeCompliancePath(rawPath);
      if (normalized && !revalidatedPaths.has(normalized)) {
        revalidatePath(normalized, "page");
        revalidatedPaths.add(normalized);
      }
    }
  }

  // Optional broad invalidation across all dynamic rule pages
  if (body.revalidate_all_rules === true) {
    revalidatePath("/compliance/[state]/[rule]", "page");
    revalidatedPaths.add("/compliance/[state]/[rule]");
  }

  return NextResponse.json({
    revalidated: true,
    paths: Array.from(revalidatedPaths),
    timestamp: new Date().toISOString(),
  });
}
