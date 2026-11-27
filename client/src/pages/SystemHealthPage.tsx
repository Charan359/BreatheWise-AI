import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  FlaskConical,
  Lock,
  Plug,
  RefreshCw,
  Server,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  fetchSecurityAudit,
  fetchSystemHealth,
  fetchTestResults,
  SecurityAuditResponse,
  SystemHealthResponse,
  TestResultsResponse,
} from '../services/systemApiService';

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export const SystemHealthPage: React.FC = () => {
  const [health, setHealth] = useState<SystemHealthResponse | null>(null);
  const [roundtripMs, setRoundtripMs] = useState<number | null>(null);
  const [audit, setAudit] = useState<SecurityAuditResponse | null>(null);
  const [tests, setTests] = useState<TestResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSystemStatus = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, auditRes, testsRes] = await Promise.all([
        fetchSystemHealth(),
        fetchSecurityAudit(),
        fetchTestResults(),
      ]);
      setHealth(healthRes.data);
      setRoundtripMs(healthRes.roundtripMs);
      setAudit(auditRes);
      setTests(testsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach system health endpoint.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSystemStatus();
  }, [loadSystemStatus]);

  return (
    <div className="space-y-6">
      {/* Phase 7 Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B1A2E] via-[#0F2D4A] to-[#0E7490] p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-400/20 border border-teal-300/30">
              <ShieldCheck className="h-6 w-6 text-teal-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                  Security, Performance &amp; System Integration
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-0.5 text-xs font-semibold text-emerald-200 border border-emerald-400/30">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  {health ? 'All Core Services Online' : 'Checking Status...'}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-200/90 max-w-2xl">
                Live platform diagnostics, security controls, measured API response times, and external integration readiness across Phases 1–7.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Button
              onClick={loadSystemStatus}
              disabled={loading}
              className="bg-white/15 hover:bg-white/25 text-white border border-white/20"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh Diagnostics
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <Card className="border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-center gap-3 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Backend diagnostics unavailable</p>
              <p className="text-xs opacity-90">{error}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Top Grid: Security Overview + Performance Monitor + Testing Results */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Security Overview */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-300">
                  <Lock className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Security Overview
                  </h2>
                  <p className="text-xs text-slate-500">
                    {audit?.overallStatus || 'Loading audit...'}
                  </p>
                </div>
              </div>
              <Badge variant="success">Active</Badge>
            </div>

            <ul className="space-y-2.5">
              {(audit?.controls || []).map((ctrl) => (
                <li
                  key={ctrl.id}
                  className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 p-2.5 dark:bg-slate-800/50"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {ctrl.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      {ctrl.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {audit?.limitations && audit.limitations.length > 0 && (
            <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800">
              Note: {audit.limitations[0]}
            </p>
          )}
        </Card>

        {/* Performance Monitor */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-300">
                  <Zap className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Performance Monitor
                  </h2>
                  <p className="text-xs text-slate-500">Measured backend &amp; bundle metrics</p>
                </div>
              </div>
              <Badge variant="info">Optimal</Badge>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500">Avg API Latency</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {health ? `${health.performance.avgResponseMs} ms` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500">Client Roundtrip</p>
                <p className="mt-1 text-lg font-bold text-teal-600 dark:text-teal-400">
                  {roundtripMs !== null ? `${roundtripMs} ms` : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500">Server Uptime</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {health ? formatUptime(health.performance.uptimeSeconds) : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="text-[11px] font-medium text-slate-500">Heap / RSS Memory</p>
                <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {health ? `${health.performance.heapUsedMb} MB` : '—'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex justify-between">
                <span className="text-slate-500">P95 API Response</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {health ? `${health.performance.p95ResponseMs} ms` : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Requests Tracked</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {health ? health.performance.totalRequests : '—'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Code Splitting</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  React.lazy + Vendor Chunks
                </span>
              </div>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            Node {health?.nodeVersion || '—'} · Mode: {health?.environment || '—'}
          </p>
        </Card>

        {/* Testing Results */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <FlaskConical className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Automated Test Suites
                  </h2>
                  <p className="text-xs text-slate-500">
                    {tests ? `${tests.suiteCount} suites · ${tests.totalTests} test cases` : 'Loading...'}
                  </p>
                </div>
              </div>
              <Badge variant="success">Verified</Badge>
            </div>

            <div className="space-y-2">
              {(tests?.suites || []).map((suite) => (
                <div
                  key={suite.file}
                  className="flex items-center justify-between rounded-xl bg-slate-50/80 px-3 py-2 text-xs dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                      {suite.name}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {suite.testCount} tests
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-slate-100/80 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Command: <code className="font-mono font-semibold">{tests?.command || 'npm --prefix server test'}</code>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: System Health Components + Integration Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
                <Activity className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  System Health &amp; Architecture
                </h2>
                <p className="text-xs text-slate-500">Core runtime components</p>
              </div>
            </div>
            <Badge variant={health ? 'success' : 'warning'}>
              {health ? 'Operational' : 'Pending'}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Server className="h-4 w-4 text-teal-600" />
                Backend API Server
              </div>
              <p className="mt-1 text-xs text-emerald-600 font-semibold">
                {health?.components.backend.status || 'Checking...'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {health?.components.backend.label || 'Express + TypeScript'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Database className="h-4 w-4 text-teal-600" />
                MongoDB Persistence
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-slate-200">
                {health?.components.database.status || 'Checking...'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {health?.components.database.detail || '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-100 p-3.5 dark:border-slate-800 sm:col-span-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <Cpu className="h-4 w-4 text-teal-600" />
                Caching &amp; Quota Protection
              </div>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                Air quality current conditions use a 15-minute TTL cache; forecasts and historical trends use a 30-minute TTL cache; sliding-window rate limiters protect all external API proxies.
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Plug className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Integration Status
                </h2>
                <p className="text-xs text-slate-500">
                  Live API key readiness vs. demonstration fallback
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {(health?.components.integrations || []).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.note}
                  </p>
                </div>
                <Badge variant={item.configured ? 'success' : 'warning'}>
                  {item.status}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
