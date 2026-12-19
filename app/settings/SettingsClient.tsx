'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Key,
  Copy,
  Check,
  ExternalLink,
  Bell,
  Mail,
  Trash2,
  Plus,
  Terminal,
} from 'lucide-react';

interface TenantData {
  id: string;
  name: string;
  stripe_account_id: string | null;
  slack_webhook_url: string | null;
  webhook_action_url: string | null;
  plan_tier: string;
}

interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
}

export default function SettingsClient({
  tenantId,
  initialTenant,
  initialKeys,
  apiBaseUrl,
}: {
  tenantId: string;
  initialTenant: TenantData | null;
  initialKeys: ApiKeyRecord[];
  apiBaseUrl: string;
}) {
  const [keys, setKeys] = useState<ApiKeyRecord[]>(initialKeys);
  const [newKeyName, setNewKeyName] = useState('Production SDK Key');
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedSdk, setCopiedSdk] = useState(false);

  const [slackUrl, setSlackUrl] = useState(initialTenant?.slack_webhook_url || '');
  const [webhookUrl, setWebhookUrl] = useState(initialTenant?.webhook_action_url || '');
  const [senderName, setSenderName] = useState(initialTenant?.name || 'Founder Team');
  const [autoSendEmails, setAutoSendEmails] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const isStripeConnected = Boolean(initialTenant?.stripe_account_id);

  async function handleGenerateKey() {
    const res = await fetch('/api/settings/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenant_id: tenantId, name: newKeyName }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setRevealedSecret(data.raw_key);
    setKeys([data.record, ...keys]);
  }

  async function handleRevokeKey(keyId: string) {
    const res = await fetch(`/api/settings/keys?id=${keyId}&tenant_id=${tenantId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setKeys(keys.filter((k) => k.id !== keyId));
    }
  }

  async function handleSaveAutomation(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSaveSuccess(false);

    const res = await fetch('/api/settings/automation', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenant_id: tenantId,
        slack_webhook_url: slackUrl || null,
        webhook_action_url: webhookUrl || null,
        sender_name: senderName,
        auto_send_emails: autoSendEmails,
      }),
    });

    setSavingSettings(false);
    if (res.ok) {
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  }

  const sdkSnippet = `import { createRetentionClient } from '@retention-engine/sdk';

const retention = createRetentionClient({
  tenantId: '${tenantId}',
  apiKey: process.env.RETENTION_API_KEY,
});

// Track core transaction actions for state nexus surveillance
retention.track({
  customerExternalId: user.stripeCustomerId,
  eventName: 'workflow_completed',
});`;

  return (
    <div className="space-y-8">
      {/* Step 1: Stripe Connect OAuth */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-xs font-mono rounded bg-indigo-500/15 text-indigo-400">
                STEP 1
              </span>
              <h2 className="text-lg font-semibold">Connect Stripe Billing Telemetry</h2>
            </div>
            <p className="text-sm text-slate-400">
              Syncs active subscriptions, MRR, and card expiration dates to surface Day-1 At-Risk revenue.
            </p>
          </div>

          {isStripeConnected ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4" />
              Connected ({initialTenant?.stripe_account_id})
            </span>
          ) : (
            <a
              href={`${apiBaseUrl}/api/v1/auth/stripe/connect?tenant_id=${tenantId}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
            >
              Connect Stripe Account
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </div>
      </section>
      {/* Step 2: SDK API Keys & Quickstart */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-indigo-500/15 text-indigo-400">
              STEP 2
            </span>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Key className="w-4 h-4 text-indigo-400" />
              Behavioral SDK API Keys
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            Generate a secret key to stream product usage and quota events from your backend or frontend.
          </p>
        </div>

        {/* Create Key Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key label (e.g., Production Server)"
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
          />
          <button
            onClick={handleGenerateKey}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Generate New Key
          </button>
        </div>

        {/* One-Time Revealed Secret Banner */}
        {revealedSecret && (
          <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-2">
            <p className="text-xs font-semibold text-amber-300">
              Copy your API key now — for security, it will never be shown again:
            </p>
            <div className="flex items-center justify-between gap-2 bg-slate-950 px-3 py-2 rounded border border-slate-800 font-mono text-xs text-emerald-400">
              <span className="truncate">{revealedSecret}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(revealedSecret);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 2000);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
              >
                {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}

        {/* Active Keys List */}
        {keys.length > 0 && (
          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
            {keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between px-4 py-3 bg-slate-950/60 text-sm">
                <div>
                  <span className="font-medium text-slate-200">{k.name}</span>
                  <span className="ml-3 font-mono text-xs text-slate-400">{k.prefix}••••••••</span>
                </div>
                <button
                  onClick={() => handleRevokeKey(k.id)}
                  className="text-slate-500 hover:text-rose-400 p-1 transition-colors"
                  title="Revoke key"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Drop-In SDK Snippet */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              Drop-in TypeScript Integration
            </span>
            <button
              onClick={() => {
                navigator.clipboard.writeText(sdkSnippet);
                setCopiedSdk(true);
                setTimeout(() => setCopiedSdk(false), 2000);
              }}
              className="inline-flex items-center gap-1 text-slate-300 hover:text-white"
            >
              {copiedSdk ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSdk ? 'Copied' : 'Copy Snippet'}
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto">
            {sdkSnippet}
          </pre>
        </div>
      </section>
      {/* Step 3: Autonomous Resend & Slack Actions */}
      <form onSubmit={handleSaveAutomation} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-xs font-mono rounded bg-indigo-500/15 text-indigo-400">
              STEP 3
            </span>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              Autonomous Retention & Slack Alerts
            </h2>
          </div>
          <p className="text-sm text-slate-400">
            Configure how the Celery worker executes saves and notifies your team when signals trigger.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Slack Incoming Webhook URL</label>
            <input
              type="url"
              value={slackUrl}
              onChange={(e) => setSlackUrl(e.target.value)}
              placeholder="https://hooks.slack.com/services/..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-slate-500">Alerts for state nexus threshold warnings (≥80% of statutory limit).</p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-300">Outbound Action Webhook (Optional)</label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://api.yourapp.com/webhooks/retention"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-slate-500">Receives signed JSON payloads when signals fire.</p>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mail className="w-4 h-4 text-emerald-400" />
            <div>
              <p className="text-sm font-medium text-slate-200">Autonomous Resend Email Sequences</p>
              <p className="text-xs text-slate-400">
                Automatically send 80% threshold warnings, mandatory registration notices, and audit reports.
              </p>
            </div>
          </div>
          <label className="inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={autoSendEmails}
              onChange={(e) => setAutoSendEmails(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:bg-emerald-600 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full relative" />
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {saveSuccess && (
            <span className="text-xs text-emerald-400 font-medium">Settings saved!</span>
          )}
          <button
            type="submit"
            disabled={savingSettings}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition-colors"
          >
            {savingSettings ? 'Saving...' : 'Save Automation Settings'}
          </button>
        </div>
      </form>


    </div>
  );
}
