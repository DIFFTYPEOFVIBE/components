'use client';

import React, { useState } from 'react';
import { Key, Copy, Check, Trash2, Plus, ShieldCheck } from 'lucide-react';

interface ApiKeyManagerProps {
  tenantId: string;
  initialKeys: any[];
  apiBaseUrl: string;
}

export default function ApiKeyManager({ tenantId, initialKeys, apiBaseUrl }: ApiKeyManagerProps) {
  const [keys, setKeys] = useState<any[]>(initialKeys);
  const [newKeyName, setNewKeyName] = useState('');
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const handleGenerateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/v1/api-keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenant_id: tenantId,
          name: newKeyName.trim() || 'SDK Ingestion Key',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setCreatedRawKey(data.api_key);
        setKeys((prev) => [data, ...prev]);
        setNewKeyName('');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm('Revoke this API key?')) return;
    try {
      const res = await fetch(`${apiBaseUrl}/api/v1/api-keys/${keyId}?tenant_id=${tenantId}`, {
        method: 'DELETE',
      });
      if (res.ok || res.status === 204) {
        setKeys((prev) => prev.filter((k) => k.id !== keyId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  return (
    <div className="p-6 rounded-xl bg-slate-900 border border-slate-800 space-y-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <Key className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-100">SDK API Keys</h2>
          <p className="text-xs text-slate-400">Authenticate client telemetry streams safely.</p>
        </div>
      </div>

      <form onSubmit={handleGenerateKey} className="flex gap-3">
        <input
          type="text"
          placeholder="Key Name (e.g. Production Web SDK)"
          value={newKeyName}
          onChange={(e) => setNewKeyName(e.target.value)}
          className="flex-1 px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={isGenerating}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> Generate
        </button>
      </form>

      {createdRawKey && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <ShieldCheck className="w-4 h-4" /> Save this API key now. It will not be shown again.
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 font-mono text-xs px-2.5 py-1.5 rounded bg-slate-950 text-emerald-300 border border-emerald-500/20 break-all select-all">
              {createdRawKey}
            </code>
            <button
              type="button"
              onClick={() => copyToClipboard(createdRawKey)}
              className="p-2 rounded bg-slate-800 text-slate-300 border border-slate-700"
            >
              {copiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs font-mono">
          <thead className="border-b border-slate-800 text-slate-400 uppercase font-sans">
            <tr>
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Prefix</th>
              <th className="pb-2 font-medium">Created</th>
              <th className="pb-2 font-medium text-right font-sans">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {keys.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-4 text-center text-slate-500 font-sans">
                  No active API keys found.
                </td>
              </tr>
            ) : (
              keys.map((k) => (
                <tr key={k.id}>
                  <td className="py-2.5 font-sans font-medium text-slate-200">{k.name}</td>
                  <td className="py-2.5 text-slate-400">{k.prefix}...</td>
                  <td className="py-2.5 text-slate-500 font-sans">
                    {k.created_at ? new Date(k.created_at).toLocaleDateString() : '—'}
                  </td>
                  <td className="py-2.5 text-right font-sans">
                    <button
                      type="button"
                      onClick={() => handleRevokeKey(k.id)}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
