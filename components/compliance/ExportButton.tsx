"use client";

import React, { useState } from "react";
import {
  parseEntitlementGateResponse,
  type EntitlementGateErrorState,
} from "@/lib/entitlementGate";
import { EntitlementGateBanner } from "@/components/compliance/EntitlementGateBanner";

export function ExportButton({ orgId }: { orgId: string }) {
  const [gateError, setGateError] = useState<EntitlementGateErrorState | null>(null);

  async function handleExport() {
    setGateError(null);
    const res = await fetch("/api/v1/compliance/exports/csv", {
      method: "POST",
      headers: { "X-Org-Id": orgId },
    });

    const parsed = await parseEntitlementGateResponse(res);
    if (parsed) {
      setGateError(parsed);
      return;
    }
    // Proceed with normal export handling...
  }

  return (
    <div className="space-y-3">
      <EntitlementGateBanner
        gateState={gateError}
        onDismiss={() => setGateError(null)}
      />
      <button
        type="button"
        onClick={handleExport}
        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
      >
        Export CSV
      </button>
    </div>
  );
}
