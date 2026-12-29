import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wand2,
} from 'lucide-react';
import { studioApi, type SocialProviderStatus } from '../services/studioApi';
import type {
  AutoModeConfig,
  SocialAnalysisReport,
  SocialCalendarItem,
  SocialPerformanceEntry,
  SocialPlatform,
} from '../types/studio';

interface SocialHubPageProps {
  calendar: SocialCalendarItem[];
  metrics: SocialPerformanceEntry[];
  analysis: SocialAnalysisReport | null;
  autoMode: AutoModeConfig;
  onUpdateCalendar: (items: SocialCalendarItem[]) => void;
  onUpdateMetrics: (entries: SocialPerformanceEntry[]) => void;
  onUpdateAnalysis: (report: SocialAnalysisReport) => void;
  onUpdateAutoMode: (cfg: AutoModeConfig) => void;
  onOpenCreateReel: (item: SocialCalendarItem) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export function SocialHubPage({
  calendar,
  metrics,
  analysis,
  autoMode,
  onUpdateCalendar,
  onUpdateMetrics,
  onUpdateAnalysis,
  onUpdateAutoMode,
  onOpenCreateReel,
  onNotify,
}: SocialHubPageProps) {
  const [tab, setTab] = useState<'calendar' | 'accounts' | 'analytics'>('calendar');
  const [providers, setProviders] = useState<SocialProviderStatus[]>([]);
  const [redirectUri, setRedirectUri] = useState(`${window.location.origin}/auth/callback`);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [busyCalendar, setBusyCalendar] = useState(false);
  const [busyAnalyze, setBusyAnalyze] = useState(false);
  const [showMetricForm, setShowMetricForm] = useState(false);
  const popupRef = useRef<Window | null>(null);

  const [metricDraft, setMetricDraft] = useState({
    title: '',
    platform: 'Instagram' as SocialPlatform,
    format: 'Instagram Reel',
    postedDay: 'MON',
    postedTime: '7:30 PM',
    hookUsed: '',
    views: '',
    reach: '',
    watchTimeSec: '',
    retentionPct: '',
    likes: '',
    comments: '',
    shares: '',
    saves: '',
  });

  const loadOAuthStatus = useCallback(async () => {
    try {
      const res = await studioApi.getSocialOAuthStatus();
      setProviders(res.providers);
      setRedirectUri(res.redirectUri || `${window.location.origin}/auth/callback`);
    } catch {
      // Ignore transient failure
    }
  }, []);

  useEffect(() => {
    loadOAuthStatus();
  }, [loadOAuthStatus]);

  // Strict same-origin OAuth popup listener
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; provider?: string; error?: string };
      if (data?.type === 'OAUTH_AUTH_SUCCESS') {
        setConnecting(null);
        loadOAuthStatus();
        onNotify(`${data.provider ? data.provider.toUpperCase() : 'Account'} connected securely!`);
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        setConnecting(null);
        onNotify(data.error || 'Account authorization was cancelled.', 'error');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadOAuthStatus, onNotify]);

  const handleConnect = async (providerId: 'instagram' | 'facebook' | 'youtube') => {
    setConnecting(providerId);
    try {
      const { url } = await studioApi.getSocialOAuthUrl(providerId);
      const win = window.open(url, 'chuskify_oauth_popup', 'width=600,height=720');
      if (!win) {
        setConnecting(null);
        onNotify('Popup was blocked. Please allow popups to connect your account.', 'error');
        return;
      }
      popupRef.current = win;
      const poll = window.setInterval(() => {
        if (win.closed) {
          window.clearInterval(poll);
          setConnecting(null);
          loadOAuthStatus();
        }
      }, 600);
    } catch (err) {
      setConnecting(null);
      onNotify(err instanceof Error ? err.message : 'OAuth setup required.', 'error');
    }
  };

  const handleDisconnect = async (providerId: 'instagram' | 'facebook' | 'youtube') => {
    try {
      await studioApi.disconnectSocialProvider(providerId);
      loadOAuthStatus();
      onNotify(`Disconnected ${providerId}.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Disconnect failed.', 'error');
    }
  };

  const handleGenerateCalendar = async () => {
    setBusyCalendar(true);
    try {
      const { calendar: nextCal } = await studioApi.generateWeeklyCalendar({ metrics, analysis });
      onUpdateCalendar(nextCal);
      onNotify('Generated a fresh 7-day AI content calendar!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not generate calendar.', 'error');
    } finally {
      setBusyCalendar(false);
    }
  };

  const handleAnalyze = async () => {
    setBusyAnalyze(true);
    try {
      const { report } = await studioApi.analyzeSocialPerformance(metrics);
      onUpdateAnalysis(report);
      onNotify('Performance report generated from your real metrics!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Analysis failed.', 'error');
    } finally {
      setBusyAnalyze(false);
    }
  };

  const handleAddMetric = () => {
    if (!metricDraft.title.trim()) {
      onNotify('Enter the post/video title.', 'error');
      return;
    }
    const entry: SocialPerformanceEntry = {
      id: `m-${Date.now()}`,
      title: metricDraft.title.trim(),
      platform: metricDraft.platform,
      format: metricDraft.format,
      postedDay: metricDraft.postedDay,
      postedTime: metricDraft.postedTime,
      hookUsed: metricDraft.hookUsed.trim() || 'Not specified',
      views: Math.max(0, Number(metricDraft.views) || 0),
      reach: Math.max(0, Number(metricDraft.reach) || 0),
      watchTimeSec: Math.max(0, Number(metricDraft.watchTimeSec) || 0),
      retentionPct: Math.min(100, Math.max(0, Number(metricDraft.retentionPct) || 0)),
      likes: Math.max(0, Number(metricDraft.likes) || 0),
      comments: Math.max(0, Number(metricDraft.comments) || 0),
      shares: Math.max(0, Number(metricDraft.shares) || 0),
      saves: Math.max(0, Number(metricDraft.saves) || 0),
      source: 'manual_log',
      loggedAt: new Date().toISOString(),
    };
    onUpdateMetrics([entry, ...metrics]);
    setMetricDraft({
      title: '',
      platform: 'Instagram',
      format: 'Instagram Reel',
      postedDay: 'MON',
      postedTime: '7:30 PM',
      hookUsed: '',
      views: '',
      reach: '',
      watchTimeSec: '',
      retentionPct: '',
      likes: '',
      comments: '',
      shares: '',
      saves: '',
    });
    setShowMetricForm(false);
    onNotify('Logged real post metrics.');
  };

  const connectedCount = providers.filter((p) => p.connected).length;

  return (
    <div className="space-y-6">
      {/* Header + Auto Mode ON/OFF Switch */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#262626] bg-[#141414] p-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#F2D98A]">Social Media Management System</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-white">
            Social Automation Hub
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#A1A1A1]">
            Connect Instagram, Facebook, and YouTube via official OAuth, plan your 7-day calendar, analyze real performance, and toggle Auto Mode anytime.
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-2 rounded-xl border border-[#2d2d2d] bg-[#0e0e0e] p-3.5 sm:min-w-[260px]">
          <div className="flex w-full items-center justify-between gap-4">
            <span className="text-sm font-semibold text-white">Auto Mode</span>
            <button
              type="button"
              role="switch"
              aria-checked={autoMode.enabled}
              onClick={() => {
                const next = !autoMode.enabled;
                onUpdateAutoMode({
                  ...autoMode,
                  enabled: next,
                  requireApprovalBeforePublish: !next,
                });
                onNotify(
                  next
                    ? 'Auto Mode ON — eligible approved queue uses predefined rules (live upload requires connected OAuth).'
                    : 'Auto Mode OFF — every post requires your manual approval before publishing.',
                  'info'
                );
              }}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                autoMode.enabled
                  ? 'bg-[#D4AF37] text-[#050505]'
                  : 'border border-[#3a3a3a] bg-[#1a1a1a] text-[#C4C4C4]'
              }`}
            >
              {autoMode.enabled ? 'ON · Auto Rules' : 'OFF · Manual Approval'}
            </button>
          </div>
          <p className="text-[11px] leading-snug text-[#8E8E8E]">
            {autoMode.enabled
              ? 'Publishes automatically once accounts are connected via OAuth.'
              : 'Recommended: AI creates drafts, you approve every single post.'}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-[#222222] bg-[#101010] p-1">
        <button
          type="button"
          onClick={() => setTab('calendar')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'calendar' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" />
          7-Day AI Content Calendar
        </button>
        <button
          type="button"
          onClick={() => setTab('accounts')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'accounts' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
          }`}
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Connected Accounts ({connectedCount}/3)
        </button>
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'analytics' ? 'bg-[#D4AF37] text-[#050505]' : 'text-[#A1A1A1] hover:text-white'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          AI Analytics &amp; Strategy ({metrics.length})
        </button>
      </div>

      {/* 7-DAY CONTENT CALENDAR */}
      {tab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#A1A1A1]">
              Weekly planner across Instagram, Facebook, and YouTube.
              {calendar.some((c) => c.isDemoSample) && (
                <span className="ml-1.5 text-[#F2D98A]">Showing starter sample week.</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busyCalendar}
                onClick={handleGenerateCalendar}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-50"
              >
                {busyCalendar ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                Generate 7-Day Plan with AI
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateCalendar(
                    calendar.map((c) => ({
                      ...c,
                      status: autoMode.enabled ? 'scheduled' : 'approved',
                    }))
                  );
                  onNotify(
                    autoMode.enabled
                      ? 'Queued all 7 slots for scheduling (connect OAuth to publish live).'
                      : 'Approved all 7 weekly slots.'
                  );
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#333333] bg-[#171717] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/50"
              >
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Approve All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {calendar.map((item) => (
              <article
                key={item.id}
                className="flex flex-col rounded-2xl border border-[#262626] bg-[#171717] p-4"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#F2D98A]">
                    {item.dayLabel} · {item.bestTime}
                  </span>
                  <span className="capitalize text-[#A1A1A1]">
                    {item.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-medium text-[#D4AF37]">{item.format}</p>
                <h3 className="mt-1 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs italic leading-relaxed text-[#DCDCDC]">
                  “{item.hook}”
                </p>
                <p className="mt-2 text-xs text-[#8E8E8E]">{item.aiReason}</p>
                <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateCalendar(
                        calendar.map((c) =>
                          c.id === item.id
                            ? {
                                ...c,
                                status:
                                  c.status === 'approved' || c.status === 'scheduled'
                                    ? 'awaiting_approval'
                                    : autoMode.enabled
                                    ? 'scheduled'
                                    : 'approved',
                              }
                            : c
                        )
                      );
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                      item.status === 'approved' || item.status === 'scheduled'
                        ? 'border border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
                        : 'bg-[#D4AF37] text-[#050505] hover:bg-[#F2D98A]'
                    }`}
                  >
                    {item.status === 'scheduled'
                      ? 'Scheduled'
                      : item.status === 'approved'
                      ? 'Approved'
                      : 'Approve'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenCreateReel(item)}
                    className="rounded-lg border border-[#333333] px-2.5 py-1.5 text-xs text-[#D4D4D4] hover:border-[#D4AF37]/50 hover:text-white"
                  >
                    Open Studio
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* OAUTH ACCOUNTS TAB */}
      {tab === 'accounts' && (
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-[#262626] bg-[#121212] p-4 text-xs leading-relaxed text-[#B5B5B5]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
            <div>
              <p className="font-semibold text-white">Official OAuth Authorization — No Passwords Ever</p>
              <p className="mt-1">
                Each platform opens its own official permission popup. Instagram requires a Professional account linked to a Facebook Page.
                Callback URI to register in Meta &amp; Google Cloud:
              </p>
              <p className="mt-1 font-mono text-[#F2D98A] break-all">{redirectUri}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {providers.map((p) => (
              <div
                key={p.id}
                className="flex flex-col rounded-2xl border border-[#262626] bg-[#171717] p-5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{p.label}</span>
                  <span
                    className={
                      p.connected
                        ? 'text-emerald-400 font-medium'
                        : p.configured
                        ? 'text-[#F2D98A]'
                        : 'text-[#A1A1A1]'
                    }
                  >
                    {p.connected
                      ? 'Connected'
                      : p.configured
                      ? 'Ready to link'
                      : 'Setup required'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#A1A1A1]">
                  {p.id === 'instagram' && 'Meta OAuth for Reels publishing & Insights (Professional account + linked Facebook Page).'}
                  {p.id === 'facebook' && 'Facebook Login for Page publishing & post engagement analytics.'}
                  {p.id === 'youtube' && 'Google OAuth for Shorts/Videos upload & YouTube Analytics.'}
                </p>
                <p className="mt-3 font-mono text-[11px] text-[#7A7A7A]">
                  Env: {p.envId}, {p.envSecret}
                </p>

                <div className="mt-auto pt-4">
                  {p.connected ? (
                    <button
                      type="button"
                      onClick={() => handleDisconnect(p.id)}
                      className="w-full rounded-lg border border-red-900/60 py-2 text-xs font-medium text-red-300 hover:bg-red-950/30"
                    >
                      Disconnect {p.label}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={connecting === p.id}
                      onClick={() => handleConnect(p.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D4AF37] py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-50"
                    >
                      {connecting === p.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5" />
                      )}
                      Connect {p.label}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={loadOAuthStatus}
            className="inline-flex items-center gap-1.5 text-xs text-[#A1A1A1] hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh connection status
          </button>
        </div>
      )}

      {/* AI PERFORMANCE ANALYTICS TAB */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-xs leading-relaxed text-[#A1A1A1]">
              AI only draws conclusions from actual platform stats (OAuth-synced or real numbers you log manually). Zero fake views, zero guaranteed viral claims.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowMetricForm(!showMetricForm)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#333333] bg-[#171717] px-3.5 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/50"
              >
                <Plus className="h-3.5 w-3.5 text-[#D4AF37]" />
                Log Real Post Metrics
              </button>
              <button
                type="button"
                disabled={busyAnalyze || metrics.length === 0}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#F2D98A] disabled:opacity-40"
              >
                {busyAnalyze ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BarChart3 className="h-3.5 w-3.5" />}
                Analyze &amp; Improve Next Week
              </button>
            </div>
          </div>

          {showMetricForm && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#262626] bg-[#171717] p-5 sm:grid-cols-4">
              <input
                placeholder="Post title *"
                value={metricDraft.title}
                onChange={(e) => setMetricDraft({ ...metricDraft, title: e.target.value })}
                className="col-span-2 rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              />
              <select
                value={metricDraft.platform}
                onChange={(e) => setMetricDraft({ ...metricDraft, platform: e.target.value as SocialPlatform })}
                className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              >
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="YouTube">YouTube</option>
              </select>
              <input
                placeholder="Format (e.g., Reel)"
                value={metricDraft.format}
                onChange={(e) => setMetricDraft({ ...metricDraft, format: e.target.value })}
                className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              />
              <input
                placeholder="Hook used"
                value={metricDraft.hookUsed}
                onChange={(e) => setMetricDraft({ ...metricDraft, hookUsed: e.target.value })}
                className="col-span-2 rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              />
              <input
                placeholder="Day (MON..SUN)"
                value={metricDraft.postedDay}
                onChange={(e) => setMetricDraft({ ...metricDraft, postedDay: e.target.value })}
                className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              />
              <input
                placeholder="Time (e.g. 7:30 PM)"
                value={metricDraft.postedTime}
                onChange={(e) => setMetricDraft({ ...metricDraft, postedTime: e.target.value })}
                className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 text-xs text-white"
              />
              <input type="number" placeholder="Views" value={metricDraft.views} onChange={(e) => setMetricDraft({ ...metricDraft, views: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Reach" value={metricDraft.reach} onChange={(e) => setMetricDraft({ ...metricDraft, reach: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Retention %" value={metricDraft.retentionPct} onChange={(e) => setMetricDraft({ ...metricDraft, retentionPct: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Watch sec" value={metricDraft.watchTimeSec} onChange={(e) => setMetricDraft({ ...metricDraft, watchTimeSec: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Likes" value={metricDraft.likes} onChange={(e) => setMetricDraft({ ...metricDraft, likes: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Comments" value={metricDraft.comments} onChange={(e) => setMetricDraft({ ...metricDraft, comments: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Shares" value={metricDraft.shares} onChange={(e) => setMetricDraft({ ...metricDraft, shares: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <input type="number" placeholder="Saves" value={metricDraft.saves} onChange={(e) => setMetricDraft({ ...metricDraft, saves: e.target.value })} className="rounded-lg border border-[#2e2e2e] bg-[#101010] px-3 py-2 font-mono text-xs text-white" />
              <div className="col-span-2 flex justify-end gap-2 sm:col-span-4">
                <button type="button" onClick={() => setShowMetricForm(false)} className="rounded-lg border border-[#333333] px-3 py-1.5 text-xs text-[#CCCCCC]">Cancel</button>
                <button type="button" onClick={handleAddMetric} className="rounded-lg bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#050505]">Save Metric</button>
              </div>
            </div>
          )}

          {metrics.length === 0 ? (
            <div className="rounded-2xl border border-[#262626] bg-[#171717] p-8 text-center">
              <BarChart3 className="mx-auto h-7 w-7 text-[#666666]" />
              <p className="mt-2 text-sm font-medium text-white">No real post performance data yet</p>
              <p className="mt-1 text-xs text-[#A1A1A1]">
                Connect Instagram/Facebook/YouTube via OAuth or log actual numbers from your published posts to unlock real AI analysis.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#262626] bg-[#171717]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#242424] bg-[#121212] text-[#A1A1A1]">
                  <tr>
                    <th className="px-4 py-3">Post</th>
                    <th className="px-4 py-3">Platform</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Retention</th>
                    <th className="px-4 py-3">Saves / Shares</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222222]">
                  {metrics.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{m.title}</div>
                        <div className="text-[#8E8E8E]">{m.postedDay} · {m.postedTime} · {m.hookUsed}</div>
                      </td>
                      <td className="px-4 py-3 text-[#F2D98A]">{m.platform} · {m.format}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-white">{m.views.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-white">{m.retentionPct}%</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-[#C4C4C4]">{m.saves} / {m.shares}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onUpdateMetrics(metrics.filter((x) => x.id !== m.id))}
                          className="p-1 text-[#A1A1A1] hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {analysis && (
            <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#D4AF37]/30 bg-[#14120b] p-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <h3 className="text-base font-semibold text-white">AI Performance Report</h3>
                <p className="mt-0.5 text-xs text-[#F2D98A]">{analysis.dataSourceSummary}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#F2D98A]">Top Insights</h4>
                <ul className="mt-1.5 space-y-1 text-xs text-[#DCDCDC]">
                  {analysis.topInsights.map((x, i) => <li key={i}>· {x}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#F2D98A]">Best Hooks &amp; Formats</h4>
                <ul className="mt-1.5 space-y-1 text-xs text-[#DCDCDC]">
                  {[...analysis.bestHooks, ...analysis.bestFormats].map((x, i) => <li key={i}>· {x}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#F2D98A]">Weak Content Diagnosis</h4>
                <ul className="mt-1.5 space-y-1 text-xs text-[#DCDCDC]">
                  {analysis.weakContentDiagnosis.map((x, i) => <li key={i}>· {x}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-[#F2D98A]">Next 7-Day Strategy</h4>
                <ul className="mt-1.5 space-y-1 text-xs text-[#DCDCDC]">
                  {analysis.nextWeekStrategy.map((x, i) => <li key={i}>· {x}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
