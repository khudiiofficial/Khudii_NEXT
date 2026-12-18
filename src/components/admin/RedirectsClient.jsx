'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ArrowRight,
  Plus,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  CornerDownRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Search,
  Trash2,
  Check,
  X,
  Download,
  Pencil,
  Loader2,
} from 'lucide-react';
import CategorySplineAreaChart from '@/components/admin/CategorySplineAreaChart';
import { confirmDialog, confirmDelete, showSuccess, showError } from '@/lib/dialogs';

const API_BASE = `${process.env.NEXT_PUBLIC_BACKEND_PATH || '/api-app'}/admin/redirects`;
const ADMIN_HEADERS = { 'Content-Type': 'application/json', 'x-khudii-surface': 'admin' };

const EMPTY_STATS = {
  total404Hits: 0,
  unique404Count: 0,
  unresolved404Count: 0,
  resolved404Count: 0,
  totalRedirectHits: 0,
  activeRedirectsCount: 0,
  totalRouteEvents: 0,
  healthRate: 100,
};

function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = typeof dateInput === 'number' ? dateInput : new Date(dateInput).getTime();
  if (!Number.isFinite(date)) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - date) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 90) return '1m ago';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 7200) return '1h ago';
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export default function RedirectsClient({ initialTab = '404' }) {
  const [activeTab, setActiveTab] = useState(initialTab === 'redirects' ? 'redirects' : '404');
  const [stats, setStats] = useState(EMPTY_STATS);
  const [logs404, setLogs404] = useState([]);
  const [redirectRules, setRedirectRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Auto-refresh countdown (120 seconds)
  const [countdown, setCountdown] = useState(120);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(() => new Date());

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [trafficCategoryFilter, setTrafficCategoryFilter] = useState('all');
  const [redirectFilter, setRedirectFilter] = useState('all');

  // Popup Modal State (Create / Edit Redirect Rule)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [modalSourcePath, setModalSourcePath] = useState('');
  const [modalDestinationPath, setModalDestinationPath] = useState('');
  const [modalStatusCode, setModalStatusCode] = useState(301);
  const [modalIsActive, setModalIsActive] = useState(true);
  const [modalNotes, setModalNotes] = useState('');
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalError, setModalError] = useState(null);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const applyFetchedData = useCallback((json) => {
    const nextRedirects = Array.isArray(json.redirects) ? json.redirects : [];
    const nextLogs = Array.isArray(json.notFound) ? json.notFound : [];
    setRedirectRules(nextRedirects);
    setLogs404(nextLogs);

    if (json.stats) {
      setStats({ ...EMPTY_STATS, ...json.stats });
    } else {
      const total404Hits = nextLogs.reduce((acc, r) => acc + Number(r.hitCount || r.hits || 0), 0);
      const unresolved404Count = nextLogs
        .filter((r) => (r.status || 'unresolved') === 'unresolved')
        .reduce((acc, r) => acc + Number(r.hitCount || r.hits || 0), 0);
      const resolved404Count = nextLogs
        .filter((r) => ['resolved', 'redirected', 'ignored'].includes(r.status))
        .reduce((acc, r) => acc + Number(r.hitCount || r.hits || 0), 0);
      const activeList = nextRedirects.filter((r) => r.isActive ?? Boolean(r.enabled));
      const totalRedirectHits = activeList.reduce((acc, r) => acc + Number(r.hitCount || r.hits || 0), 0);
      const totalRouteEvents = total404Hits + totalRedirectHits;
      const handledEvents = totalRedirectHits + resolved404Count;
      const healthRate = totalRouteEvents > 0 ? Math.round((handledEvents / totalRouteEvents) * 100) : 100;
      setStats({
        total404Hits,
        unique404Count: nextLogs.length,
        unresolved404Count,
        resolved404Count,
        totalRedirectHits,
        activeRedirectsCount: activeList.length,
        totalRouteEvents,
        healthRate,
      });
    }

    setLoadError('');
    setLastRefreshedAt(new Date());
    setCountdown(120);
  }, []);

  const fetchRedirectsPayload = useCallback(async (signal) => {
    const res = await fetch(API_BASE, {
      credentials: 'include',
      headers: ADMIN_HEADERS,
      cache: 'no-store',
      signal,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Unable to load redirects & 404 telemetry');
    return json;
  }, []);

  const refreshDataAsync = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setIsRefreshing(true);
    setLoadError('');
    try {
      const json = await fetchRedirectsPayload();
      applyFetchedData(json);
    } catch (err) {
      setLoadError(err.message || 'Failed to load redirects data.');
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  }, [applyFetchedData, fetchRedirectsPayload]);

  useEffect(() => {
    const controller = new AbortController();
    fetchRedirectsPayload(controller.signal)
      .then((json) => applyFetchedData(json))
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setLoadError(err.message || 'Failed to load redirects data.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [applyFetchedData, fetchRedirectsPayload]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchRedirectsPayload()
            .then((json) => applyFetchedData(json))
            .catch(() => {});
          return 120;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [applyFetchedData, fetchRedirectsPayload]);

  const handleResetCounters = async () => {
    const ok = await confirmDialog({
      title: 'Reset Traffic Counters?',
      text: 'Reset the 404 and redirect hit counters back to zero? This clears live traffic totals.',
      status: 'warning',
      confirmText: 'Reset Counters',
      cancelText: 'Cancel',
    });
    if (!ok) return;

    setIsRefreshing(true);
    try {
      const res = await fetch(`${API_BASE}/reset-counters`, {
        method: 'POST',
        credentials: 'include',
        headers: ADMIN_HEADERS,
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || 'Failed to reset counters');
      await refreshDataAsync();
      showSuccess('Traffic counters reset to zero');
    } catch (err) {
      showError('Reset failed', err.message);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Chart & Legend Breakdown Data (Khudii color scheme)
  const pieData = useMemo(() => {
    const activeRedirHits = stats.totalRedirectHits || 0;
    const resolvedHits = stats.resolved404Count || 0;
    const unresolvedHits = stats.unresolved404Count || 0;
    const total = Math.max(activeRedirHits + resolvedHits + unresolvedHits, 1);

    const pActive = Math.round((activeRedirHits / total) * 1000) / 10;
    const pResolved = Math.round((resolvedHits / total) * 1000) / 10;
    const pUnresolved = Math.round((unresolvedHits / total) * 1000) / 10;

    return [
      {
        name: 'Active Redirects (301/308)',
        value: activeRedirHits,
        pct: pActive,
        color: '#2563EB', // Khudii Cobalt Blue
        description: `${stats.activeRedirectsCount} rules active`,
      },
      {
        name: 'Resolved / Fixed 404s',
        value: resolvedHits,
        pct: pResolved,
        color: '#0EA5E9', // Sky Blue
        description: 'Fixed & remapped',
      },
      {
        name: 'Unresolved 404 Errors',
        value: unresolvedHits,
        pct: pUnresolved,
        color: '#ed0026', // Khudii Crimson Red
        description: `${stats.unique404Count} unique broken URLs`,
      },
    ];
  }, [stats]);

  const handleOpenRedirectFrom404 = (sourceUrl) => {
    setEditingId(null);
    setModalSourcePath(sourceUrl);
    setModalDestinationPath('');
    setModalStatusCode(301);
    setModalIsActive(true);
    setModalNotes(`Auto-created from 404 detection for ${sourceUrl}`);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleOpenNewRedirect = () => {
    setEditingId(null);
    setModalSourcePath('');
    setModalDestinationPath('');
    setModalStatusCode(301);
    setModalIsActive(true);
    setModalNotes('');
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditRedirect = (rule) => {
    setEditingId(rule.id);
    setModalSourcePath(rule.sourcePath || '');
    setModalDestinationPath(rule.destinationPath || '');
    setModalStatusCode(Number(rule.statusCode || 301));
    setModalIsActive(Boolean(rule.isActive));
    setModalNotes(rule.notes || '');
    setModalError(null);
    setIsModalOpen(true);
  };

  const handleSubmitRedirectModal = async (e) => {
    e.preventDefault();
    if (!modalSourcePath.trim() || !modalDestinationPath.trim()) {
      setModalError('Source and Destination paths are required.');
      return;
    }
    setModalSubmitting(true);
    setModalError(null);

    try {
      const endpoint = editingId ? `${API_BASE}/${editingId}` : API_BASE;
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        credentials: 'include',
        headers: ADMIN_HEADERS,
        body: JSON.stringify({
          sourcePath: modalSourcePath.trim(),
          destinationPath: modalDestinationPath.trim(),
          statusCode: modalStatusCode,
          isActive: modalIsActive,
          notes: modalNotes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || json.success === false) {
        throw new Error(json.message || 'Failed to save redirect rule.');
      }

      setIsModalOpen(false);
      await refreshDataAsync();
      showSuccess(editingId ? 'Redirect rule updated' : 'Redirect rule created & activated');
    } catch (err) {
      setModalError(err.message || 'Failed to save redirect rule.');
    } finally {
      setModalSubmitting(false);
    }
  };

  const handleToggleRedirect = async (id, currentActive) => {
    const nextActive = !currentActive;
    setRedirectRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, isActive: nextActive } : r)),
    );
    try {
      const res = await fetch(`${API_BASE}/${id}/toggle`, {
        method: 'PATCH',
        credentials: 'include',
        headers: ADMIN_HEADERS,
        body: JSON.stringify({ isActive: nextActive }),
      });
      if (!res.ok) throw new Error('Unable to update redirect status');
      await refreshDataAsync({ silent: true });
    } catch (err) {
      showError('Update failed', err.message);
      await refreshDataAsync({ silent: true });
    }
  };

  const handleDeleteRedirect = async (id, sourcePath) => {
    const ok = await confirmDelete(sourcePath ? `redirect rule for "${sourcePath}"` : 'redirect rule');
    if (!ok) return;
    setRedirectRules((prev) => prev.filter((r) => r.id !== id));
    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: ADMIN_HEADERS,
      });
      if (!res.ok) throw new Error('Delete failed');
      await refreshDataAsync({ silent: true });
      showSuccess('Redirect rule removed');
    } catch (err) {
      showError('Delete failed', err.message);
      await refreshDataAsync({ silent: true });
    }
  };

  const handleToggle404Status = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'resolved' ? 'unresolved' : 'resolved';
    setLogs404((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)),
    );
    try {
      const res = await fetch(`${API_BASE}/404/${id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: ADMIN_HEADERS,
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update 404 status');
      await refreshDataAsync({ silent: true });
    } catch (err) {
      showError('Update failed', err.message);
      await refreshDataAsync({ silent: true });
    }
  };

  const handleDelete404 = async (id, path) => {
    const ok = await confirmDelete(path ? `404 detection log for "${path}"` : '404 detection log');
    if (!ok) return;
    setLogs404((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await fetch(`${API_BASE}/404/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: ADMIN_HEADERS,
      });
      if (!res.ok) throw new Error('Delete failed');
      await refreshDataAsync({ silent: true });
      showSuccess('404 detection removed');
    } catch (err) {
      showError('Delete failed', err.message);
      await refreshDataAsync({ silent: true });
    }
  };

  const filtered404Logs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs404.filter((item) => {
      const matchSearch =
        !q ||
        (item.path && item.path.toLowerCase().includes(q)) ||
        (item.referer && item.referer.toLowerCase().includes(q)) ||
        (item.botCategory && item.botCategory.toLowerCase().includes(q)) ||
        (item.botName && item.botName.toLowerCase().includes(q));

      const matchStatus = statusFilter === 'all' || item.status === statusFilter;

      let matchCategory = true;
      if (trafficCategoryFilter === 'human') {
        matchCategory = item.botCategory === 'Human / Browser' || (!item.botCategory && !item.isKnownEngine);
      } else if (trafficCategoryFilter === 'engines') {
        matchCategory =
          Boolean(item.isKnownEngine) ||
          item.botCategory === 'Search Engine Crawler' ||
          item.botCategory === 'AI Search & Answer Bot';
      } else if (trafficCategoryFilter === 'scanners') {
        matchCategory =
          item.botCategory === 'Vulnerability / Exploit Scanner' || item.status === 'ignored';
      }

      return matchSearch && matchStatus && matchCategory;
    });
  }, [logs404, searchQuery, statusFilter, trafficCategoryFilter]);

  const filteredRedirectRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return redirectRules.filter((item) => {
      const matchSearch =
        !q ||
        (item.sourcePath && item.sourcePath.toLowerCase().includes(q)) ||
        (item.destinationPath && item.destinationPath.toLowerCase().includes(q)) ||
        (item.notes && item.notes.toLowerCase().includes(q));
      const matchActive =
        redirectFilter === 'all' ||
        (redirectFilter === 'active' && item.isActive) ||
        (redirectFilter === 'inactive' && !item.isActive);
      return matchSearch && matchActive;
    });
  }, [redirectRules, searchQuery, redirectFilter]);

  const handleExportCsv = () => {
    const headers =
      activeTab === '404'
        ? [
            'ID',
            'Broken URL Path',
            'Status',
            'Traffic Type',
            'Bot Name',
            'Hits',
            'Referer',
            'Redirect To',
            'First Detected',
            'Last Detected',
          ]
        : [
            'ID',
            'Source Path',
            'Destination Path',
            'HTTP Status Code',
            'Status',
            'Total Hits',
            'Human Hits',
            'Search Engine Hits',
            'Notes',
            'Created At',
            'Updated At',
            'Last Triggered',
          ];

    const rows =
      activeTab === '404'
        ? filtered404Logs.map((log) => [
            log.id,
            log.path,
            log.status,
            log.botCategory || (log.isKnownEngine ? 'Search Engine Crawler' : 'Human / Browser'),
            log.botName || '',
            log.hitCount,
            log.referer || '',
            log.redirectTo || '',
            log.createdAt,
            log.updatedAt,
          ])
        : filteredRedirectRules.map((rule) => [
            rule.id,
            rule.sourcePath,
            rule.destinationPath,
            rule.statusCode,
            rule.isActive ? 'Active' : 'Inactive',
            rule.hitCount,
            rule.humanHits || 0,
            rule.knownEngineHits || 0,
            rule.notes || '',
            rule.createdAt,
            rule.updatedAt,
            rule.lastHitAt || '',
          ]);

    if (rows.length === 0) return;

    const csvCell = (value) => {
      let text = String(value ?? '');
      if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };

    const csvContent =
      '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${activeTab === '404' ? '404_detections' : 'url_redirects'}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 pb-12">
      {/* ── Top Header Banner & Real-Time Sync Controls ── */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs md:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2563EB]" />
              </span>
              Real-Time Traffic Engine
            </div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[#02236E]">
              URL Redirects &amp; 404 Not Found Center
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Inspect live 404 detections, manage canonical 301/302/307/308 redirects, and auto-heal broken links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-[#f8faff] px-3 py-1.5 text-xs font-medium text-slate-700">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>
                Auto-refreshes in{' '}
                <span className="font-mono font-bold text-[#02236E]">{countdown}s</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-[11px] text-slate-500">
                Synced {formatRelativeTime(lastRefreshedAt)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => refreshDataAsync()}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#02236E] transition-colors hover:bg-blue-100 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#2563EB]' : ''}`}
              />
              {isRefreshing ? 'Refreshing...' : 'Refresh Now'}
            </button>

            <button
              type="button"
              onClick={handleOpenNewRedirect}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#02236E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#033096] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              New Redirect Rule
            </button>
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700"
          >
            {loadError}
          </div>
        )}

        {/* ── Visual Metric Breakdown & Spline Area Graph + Quick Stat Highlights ── */}
        <div className="mt-6 items-center gap-6 border-t border-slate-100 pt-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200/70 bg-[#f8faff] p-4 mb-4 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Route Breakdown &amp; Health Trajectory
              </span>
              <span className="rounded border border-blue-200/80 bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#02236E]">
                {stats.healthRate}% Health
              </span>
            </div>

            <CategorySplineAreaChart
              data={pieData.map((item) => ({
                name: item.name,
                value: item.value,
                pct: item.pct,
                color: item.color,
                subtext: item.description,
              }))}
              height={210}
              compact
              valueLabel="Hits"
              color="#2563EB"
            />

            <div className="w-full space-y-1.5 border-t border-slate-200/60 pt-2">
              {pieData.map((slice) => (
                <div
                  key={slice.name}
                  className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-white p-1.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate text-[11px] font-medium text-slate-800">
                      {slice.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 pl-2">
                    <span className="font-mono text-[11px] text-slate-500">{slice.value}</span>
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold"
                      style={{
                        backgroundColor: `${slice.color}15`,
                        color: slice.color,
                      }}
                    >
                      {slice.pct}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stat Highlights */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-7">
            <div className="rounded-xl border border-slate-200/80 bg-[#f8faff] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                <span>404 Hits</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetCounters}
                    disabled={isRefreshing}
                    className="rounded-md border border-red-200 bg-red-50 p-1 text-[#ed0026] transition hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                    title="Reset 404 counter"
                    aria-label="Reset 404 counter"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                  <AlertTriangle className="h-3.5 w-3.5 text-[#ed0026]" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-black text-[#ed0026]">{stats.total404Hits}</span>
                <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                  {stats.unresolved404Count} Unfixed
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-[#f8faff] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                <span>Redirect Hits</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetCounters}
                    disabled={isRefreshing}
                    className="rounded-md border border-blue-200 bg-blue-50 p-1 text-[#02236E] transition hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                    title="Reset redirect counter"
                    aria-label="Reset redirect counter"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                  <CornerDownRight className="h-3.5 w-3.5 text-[#2563EB]" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-black text-[#02236E]">
                  {stats.totalRedirectHits}
                </span>
                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-[#02236E]">
                  {stats.activeRedirectsCount} Rules
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-[#f8faff] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                <span>Resolved 404s</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-sky-600" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-black text-sky-700">{stats.resolved404Count}</span>
                <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                  Fixed
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-[#f8faff] p-3.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
                <span>Route Health</span>
                <ShieldCheck className="h-3.5 w-3.5 text-[#02236E]" />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-black text-[#02236E]">
                  {stats.healthRate}%
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                    stats.healthRate >= 80
                      ? 'bg-blue-50 text-[#02236E]'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {stats.healthRate >= 80 ? 'Healthy' : 'Monitor'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Tabbed Routes Table Section ── */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        {/* Tab Header & Filtering Bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 bg-[#f8faff] p-4 md:flex-row md:items-center">
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => handleTabChange('404')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === '404'
                  ? 'bg-white text-[#02236E] shadow-xs'
                  : 'text-slate-600 hover:text-[#02236E]'
              }`}
            >
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  activeTab === '404' ? 'text-[#ed0026]' : 'text-slate-400'
                }`}
              />
              404 Detections
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  activeTab === '404'
                    ? 'bg-red-100 text-[#ed0026]'
                    : 'bg-slate-300/70 text-slate-600'
                }`}
              >
                {logs404.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTabChange('redirects')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'redirects'
                  ? 'bg-white text-[#02236E] shadow-xs'
                  : 'text-slate-600 hover:text-[#02236E]'
              }`}
            >
              <CornerDownRight
                className={`h-3.5 w-3.5 ${
                  activeTab === 'redirects' ? 'text-[#2563EB]' : 'text-slate-400'
                }`}
              />
              URL Redirects
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  activeTab === 'redirects'
                    ? 'bg-blue-100 text-[#02236E]'
                    : 'bg-slate-300/70 text-slate-600'
                }`}
              >
                {redirectRules.length}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px]">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search path, target, or referer..."
                className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-8 text-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {activeTab === '404' ? (
              <>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  aria-label="Filter 404 by status"
                >
                  <option value="all">All Statuses</option>
                  <option value="unresolved">Unresolved Only</option>
                  <option value="resolved">Resolved Only</option>
                  <option value="redirected">Redirected</option>
                  <option value="ignored">Ignored Probes</option>
                </select>
                <select
                  value={trafficCategoryFilter}
                  onChange={(e) => setTrafficCategoryFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  aria-label="Filter 404 by traffic category"
                >
                  <option value="all">All Traffic Types</option>
                  <option value="human">Human Traffic Only</option>
                  <option value="engines">Search Engines &amp; AI</option>
                  <option value="scanners">Scanners &amp; Probes</option>
                </select>
              </>
            ) : (
              <select
                value={redirectFilter}
                onChange={(e) => setRedirectFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                aria-label="Filter redirect rules"
              >
                <option value="all">All Rules</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={
                activeTab === '404'
                  ? filtered404Logs.length === 0
                  : filteredRedirectRules.length === 0
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#02236E] transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              title="Download records matching the current filters"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV (
              {activeTab === '404' ? filtered404Logs.length : filteredRedirectRules.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#02236E]" />
            Loading live route telemetry...
          </div>
        ) : (
          <>
            {/* ── Tab 1: 404 Detections Table ── */}
            {activeTab === '404' && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-[#f5f7fc] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Broken URL Path</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-center">Hits</th>
                      <th className="px-4 py-3">Referer / Source</th>
                      <th className="px-4 py-3">Last Detected (Real-Time)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filtered404Logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                          <p className="font-medium text-slate-600">
                            No 404 detections match your criteria.
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            Broken links will automatically be logged here in real-time.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filtered404Logs.map((log) => {
                        const isUnresolved = log.status === 'unresolved';
                        const isRedirected = log.status === 'redirected';
                        const isResolved = log.status === 'resolved';

                        return (
                          <tr
                            key={log.id || log.path}
                            className="group transition-colors hover:bg-blue-50/40"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span className="break-all font-mono font-semibold text-[#02236E]">
                                  {log.path}
                                </span>
                              </div>
                              {log.redirectTo && (
                                <div className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#2563EB]">
                                  <CornerDownRight className="h-3 w-3" />
                                  <span>Redirects to: {log.redirectTo}</span>
                                </div>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="flex flex-col items-start gap-1">
                                {isUnresolved && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#ed0026]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#ed0026]" />
                                    Unresolved
                                  </span>
                                )}
                                {isResolved && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                                    <Check className="h-2.5 w-2.5 text-sky-600" />
                                    Resolved
                                  </span>
                                )}
                                {isRedirected && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#02236E]">
                                    <CornerDownRight className="h-2.5 w-2.5 text-[#2563EB]" />
                                    Redirected
                                  </span>
                                )}
                                {log.status === 'ignored' && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                                    Ignored Probe
                                  </span>
                                )}
                                {log.botCategory && (
                                  <span
                                    title={log.botCategory}
                                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[9px] font-semibold ${
                                      log.isKnownEngine
                                        ? 'border-blue-200 bg-blue-50 text-[#02236E]'
                                        : log.botCategory.includes('Scanner')
                                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                                          : 'border-slate-200 bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {log.botName ? log.botName : log.botCategory}
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-center">
                              <span className="rounded border border-slate-200/80 bg-slate-100 px-2 py-0.5 font-mono font-bold text-slate-800">
                                {log.hitCount}
                              </span>
                            </td>

                            <td className="max-w-[200px] truncate px-4 py-3 text-[11px] text-slate-500">
                              {log.referer ? (
                                <span title={log.referer} className="hover:text-slate-800">
                                  {log.referer}
                                </span>
                              ) : (
                                <span className="italic text-slate-400">Direct / Unknown</span>
                              )}
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="font-medium text-slate-800">
                                {formatDateTime(log.updatedAt)}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-[#2563EB]">
                                <Clock className="h-2.5 w-2.5" />
                                {formatRelativeTime(log.updatedAt)}
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenRedirectFrom404(log.path)}
                                  title="Apply Redirection for this path"
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-[#02236E] transition-colors hover:bg-blue-100 cursor-pointer"
                                >
                                  <CornerDownRight className="h-3 w-3" />
                                  Apply Redirect
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggle404Status(log.id, log.status)}
                                  title={isResolved ? 'Mark as Unresolved' : 'Mark as Resolved'}
                                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#02236E] cursor-pointer"
                                >
                                  {isResolved ? (
                                    <X className="h-3.5 w-3.5 text-[#ed0026]" />
                                  ) : (
                                    <Check className="h-3.5 w-3.5 text-[#2563EB]" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleDelete404(log.id, log.path)}
                                  title="Delete 404 record"
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-[#ed0026] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* ── Tab 2: URL Redirects Table ── */}
            {activeTab === 'redirects' && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-[#f5f7fc] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Source Path</th>
                      <th className="px-4 py-3">Destination Path</th>
                      <th className="px-4 py-3 text-center">Type</th>
                      <th className="px-4 py-3 text-center">Hits</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last Triggered (Real-Time)</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredRedirectRules.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-400">
                          <CornerDownRight className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                          <p className="font-medium text-slate-600">No redirect rules found.</p>
                          <button
                            type="button"
                            onClick={handleOpenNewRedirect}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#02236E] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#033096] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Create First Redirect Rule
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredRedirectRules.map((rule) => {
                        const isPermanent = rule.statusCode === 301 || rule.statusCode === 308;
                        return (
                          <tr
                            key={rule.id}
                            className="group transition-colors hover:bg-blue-50/40"
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 font-mono font-bold text-[#02236E]">
                                <span className="text-slate-400">FROM:</span>
                                <span className="break-all">{rule.sourcePath}</span>
                              </div>
                              {rule.notes && (
                                <p className="mt-0.5 max-w-xs truncate text-[11px] text-slate-400">
                                  {rule.notes}
                                </p>
                              )}
                            </td>

                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5 font-mono font-medium text-[#2563EB]">
                                <ArrowRight className="h-3 w-3 shrink-0 text-[#2563EB]" />
                                <span className="break-all">{rule.destinationPath}</span>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-center">
                              <span
                                className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                                  isPermanent
                                    ? 'border-blue-200 bg-blue-50 text-[#02236E]'
                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                              >
                                {rule.statusCode} {isPermanent ? 'Permanent' : 'Temporary'}
                              </span>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-center">
                              <div className="flex flex-col items-center gap-0.5">
                                <span className="rounded border border-slate-200/80 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                                  {rule.hitCount} total
                                </span>
                                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-500">
                                  <span title="Human / Browser hits" className="font-semibold text-[#02236E]">
                                    Human: {rule.humanHits || 0}
                                  </span>
                                  <span>•</span>
                                  <span
                                    title="Search Engine / Verified Bot hits"
                                    className="font-semibold text-sky-700"
                                  >
                                    Bot: {rule.knownEngineHits || 0}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              <button
                                type="button"
                                onClick={() => handleToggleRedirect(rule.id, rule.isActive)}
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                                  rule.isActive
                                    ? 'border-blue-200 bg-blue-50 text-[#02236E] hover:bg-blue-100'
                                    : 'border-slate-200 bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    rule.isActive ? 'bg-[#2563EB]' : 'bg-slate-400'
                                  }`}
                                />
                                {rule.isActive ? 'Active' : 'Disabled'}
                              </button>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="font-medium text-slate-800">
                                {rule.lastHitAt
                                  ? formatDateTime(rule.lastHitAt)
                                  : formatDateTime(rule.updatedAt)}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-[#2563EB]">
                                <Clock className="h-2.5 w-2.5" />
                                {rule.lastHitAt
                                  ? formatRelativeTime(rule.lastHitAt)
                                  : formatRelativeTime(rule.updatedAt)}
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditRedirect(rule)}
                                  title="Edit Redirect Rule"
                                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#02236E] cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRedirect(rule.id, rule.sourcePath)}
                                  title="Delete Redirect Rule"
                                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-[#ed0026] cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Popup Modal: Apply / Edit Redirection Rule ── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="redirect-modal-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h3 id="redirect-modal-title" className="text-base font-extrabold text-[#02236E]">
                  {editingId ? 'Edit URL Redirect Rule' : 'Apply Canonical URL Redirection'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Point obsolete or broken paths to active canonical pages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitRedirectModal} className="space-y-4 p-5">
              {modalError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-[#ed0026]"
                >
                  {modalError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Source Path (From)
                </label>
                <input
                  type="text"
                  required
                  value={modalSourcePath}
                  onChange={(e) => setModalSourcePath(e.target.value)}
                  placeholder="/old-broken-page"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Any request matching this exact path will trigger the redirect.
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Destination Target (To)
                </label>
                <input
                  type="text"
                  required
                  value={modalDestinationPath}
                  onChange={(e) => setModalDestinationPath(e.target.value)}
                  placeholder="/organizations or https://..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Can be an internal path (e.g. <code>/contact</code>) or full external URL.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    HTTP Status Code
                  </label>
                  <select
                    value={modalStatusCode}
                    onChange={(e) => setModalStatusCode(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value={301}>301 Moved Permanently (SEO Standard)</option>
                    <option value={308}>308 Permanent Redirect</option>
                    <option value={302}>302 Found / Temporary Redirect</option>
                    <option value={307}>307 Temporary Redirect</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Internal Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    placeholder="e.g. Legacy URL migration"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={modalIsActive}
                  onChange={(e) => setModalIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#02236E] focus:ring-[#2563EB]"
                />
                Enable redirect rule immediately
              </label>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSubmitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#02236E] px-4 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#033096] disabled:opacity-60 cursor-pointer"
                >
                  {modalSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {modalSubmitting
                    ? 'Saving Rule...'
                    : editingId
                      ? 'Save Changes'
                      : 'Save & Activate Redirect'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
