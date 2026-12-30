import { useState } from 'react';
import { CheckCircle2, Loader2, Plug, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AdapterConnectionInfo } from '../types/studio';

interface ConnectionsPageProps {
  adapters: AdapterConnectionInfo[];
  onTestGemini: () => Promise<{ ok: boolean; model?: string; message: string }>;
  onRefreshStatus: () => Promise<void>;
}

export function ConnectionsPage({
  adapters,
  onTestGemini,
  onRefreshStatus,
}: ConnectionsPageProps) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await onTestGemini();
      setTestResult(res);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F1F5F9]">API Connections</h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Modular adapter status across Phases 1–4. Secrets are managed server-side through environment variables — never pasted into the browser.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              try {
                await onRefreshStatus();
              } finally {
                setRefreshing(false);
              }
            }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2B3A55] bg-[#080B14] px-3.5 py-2 text-xs font-medium text-[#F1F5F9] hover:border-[#A855F7]/55"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#00D4FF] px-4 py-2 text-xs font-semibold text-[#080B14] hover:bg-[#33DDFF] disabled:opacity-50"
          >
            {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
            Test Gemini Connection
          </button>
        </div>
      </div>

      {testResult && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${
            testResult.ok
              ? 'border-[#10B981]/30 bg-[#10B981]/12 text-[#6EE7B7]'
              : 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#FCD34D]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {testResult.message}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-[#1F2A3E] bg-[#111827] px-4 py-3 text-xs leading-relaxed text-[#94A3B8]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00D4FF]" />
        <p>
          Configure environment secrets in your platform&apos;s Settings &gt; Secrets panel (or server <span className="font-mono text-[#CBD5E1]">.env</span>). Unconnected external providers never pretend to be live — they clearly indicate demo fallback or setup required.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {adapters.map((adapter) => (
          <article
            key={adapter.id}
            className="flex flex-col rounded-2xl border border-[#1F2A3E] bg-[#080B14] p-5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#94A3B8]">
                {adapter.phase} · {adapter.category}
              </span>
              <span
                className={`font-semibold ${
                  adapter.connected
                    ? 'text-[#10B981]'
                    : adapter.mode === 'demo_fallback'
                    ? 'text-[#C084FC]'
                    : 'text-[#94A3B8]'
                }`}
              >
                {adapter.connected
                  ? 'Connected'
                  : adapter.mode === 'demo_fallback'
                  ? 'Demo fallback active'
                  : 'Setup required'}
              </span>
            </div>

            <h3 className="mt-2 text-base font-semibold text-[#F1F5F9]">{adapter.name}</h3>
            <p className="mt-0.5 text-xs font-medium text-[#00D4FF]">{adapter.provider}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">{adapter.description}</p>

            <dl className="mt-4 space-y-1.5 border-t border-[#1F2A3E] pt-3 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Environment variable</dt>
                <dd className="font-mono text-[#F1F5F9]">{adapter.envVar}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#94A3B8]">Active behavior</dt>
                <dd className="text-right text-[#CBD5E1]">{adapter.activeCapability}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
