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
          <h1 className="text-2xl font-bold tracking-tight text-white">API Connections</h1>
          <p className="mt-1 text-sm text-[#A1A1A1]">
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
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333333] bg-[#171717] px-3.5 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh Status
          </button>
          <button
            type="button"
            disabled={testing}
            onClick={handleTest}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-50"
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
              ? 'border-emerald-800/60 bg-emerald-950/30 text-emerald-200'
              : 'border-amber-800/60 bg-amber-950/30 text-amber-200'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {testResult.message}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-[#262626] bg-[#121212] px-4 py-3 text-xs leading-relaxed text-[#A1A1A1]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
        <p>
          Configure environment secrets in your platform&apos;s Settings &gt; Secrets panel (or server <span className="font-mono text-[#D4D4D4]">.env</span>). Unconnected external providers never pretend to be live — they clearly indicate demo fallback or setup required.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {adapters.map((adapter) => (
          <article
            key={adapter.id}
            className="flex flex-col rounded-2xl border border-[#262626] bg-[#171717] p-5"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#A1A1A1]">
                {adapter.phase} · {adapter.category}
              </span>
              <span
                className={`font-semibold ${
                  adapter.connected
                    ? 'text-emerald-400'
                    : adapter.mode === 'demo_fallback'
                    ? 'text-[#F2D98A]'
                    : 'text-[#A1A1A1]'
                }`}
              >
                {adapter.connected
                  ? 'Connected'
                  : adapter.mode === 'demo_fallback'
                  ? 'Demo fallback active'
                  : 'Setup required'}
              </span>
            </div>

            <h3 className="mt-2 text-base font-semibold text-white">{adapter.name}</h3>
            <p className="mt-0.5 text-xs font-medium text-[#D4AF37]">{adapter.provider}</p>
            <p className="mt-2 text-sm leading-relaxed text-[#B8B8B8]">{adapter.description}</p>

            <dl className="mt-4 space-y-1.5 border-t border-[#242424] pt-3 text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-[#7A7A7A]">Environment variable</dt>
                <dd className="font-mono text-[#E5E5E5]">{adapter.envVar}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#7A7A7A]">Active behavior</dt>
                <dd className="text-right text-[#C4C4C4]">{adapter.activeCapability}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
