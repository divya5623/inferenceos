import React, { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { apiFetch } from '../api';
import { Badge, Card } from '../components/ui';

export const ObservabilityPage: React.FC = () => {
  const [subTab, setSubTab] = useState<'metrics' | 'traces' | 'logs'>('metrics');
  const [data, setData] = useState<any>(null);
  const [live, setLive] = useState(true);

  const load = () => {
    apiFetch('/v1/observability').then(setData).catch(() => {});
  };

  useEffect(() => {
    load();
    if (!live) return;
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [live]);

  const kpis = data?.kpis || {
    request_rate: '1.2K/min',
    request_rate_delta: '8.4%',
    error_rate: '0.12%',
    error_rate_delta: '0.02%',
    p95_latency: '623ms',
    p95_delta: '12.1%',
    active_users: '2.8K',
    active_users_delta: '6.7%',
  };

  const logs = data?.logs || [];
  const traces = data?.traces || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Observability</h1>
          <p className="mt-1 text-sm text-slate-400">Monitor, trace and debug your AI infrastructure</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setLive((v) => !v)}
            className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
              live
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-600 bg-slate-800 text-slate-300'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${live ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'}`} />
            {live ? 'Live' : 'Paused'}
          </button>
          <button
            onClick={load}
            className="rounded-xl border border-indigo-500/25 bg-[#0e122d] p-2 text-slate-300 hover:text-white"
            title="Refresh telemetry"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['metrics', 'Metrics'],
          ['traces', 'Traces'],
          ['logs', 'Logs'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSubTab(id as any)}
            className={`border-b-2 pb-2.5 font-medium transition ${
              subTab === id
                ? 'border-violet-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'metrics' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <div className="text-xs text-slate-400">Request Rate</div>
              <div className="mt-1 text-2xl font-bold text-white">{kpis.request_rate}</div>
              <div className="mt-1 text-xs font-medium text-emerald-400">↑ {kpis.request_rate_delta}</div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Error Rate</div>
              <div className="mt-1 text-2xl font-bold text-rose-400">{kpis.error_rate}</div>
              <div className="mt-1 text-xs font-medium text-emerald-400">↓ {kpis.error_rate_delta}</div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">P95 Latency</div>
              <div className="mt-1 text-2xl font-bold text-white">{kpis.p95_latency}</div>
              <div className="mt-1 text-xs font-medium text-emerald-400">↓ {kpis.p95_delta}</div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Active Users</div>
              <div className="mt-1 text-2xl font-bold text-white">{kpis.active_users}</div>
              <div className="mt-1 text-xs font-medium text-emerald-400">↑ {kpis.active_users_delta}</div>
            </Card>
          </div>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Recent Logs</h2>
              <button
                onClick={() => setSubTab('logs')}
                className="flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                View All <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2.5 font-mono text-xs">
              {logs.slice(0, 6).map((l: any) => (
                <div
                  key={l.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-indigo-500/15 bg-[#090c22] px-3.5 py-2.5"
                >
                  <Badge tone={l.level === 'WARN' ? 'amber' : 'emerald'}>{l.level}</Badge>
                  <span className="text-slate-400">{l.time_str}</span>
                  <span className="text-slate-200">{l.message}</span>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}

      {subTab === 'traces' && (
        <div className="space-y-3">
          {traces.map((tr: any) => (
            <Card key={tr.trace_id}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Badge tone={tr.status === 'WARN' ? 'amber' : 'emerald'}>{tr.status}</Badge>
                  <span className="font-mono text-xs text-violet-300">{tr.trace_id}</span>
                  <span className="text-sm font-semibold text-white">{tr.service}</span>
                </div>
                <span className="font-mono text-xs text-slate-300">{tr.latency_ms}ms</span>
              </div>
              <div className="space-y-1.5 pl-4 border-l border-indigo-500/30">
                {tr.spans.map((sp: any) => (
                  <div key={sp.name} className="flex items-center justify-between text-xs text-slate-300">
                    <span className="font-mono">{sp.name}</span>
                    <span className="font-mono text-emerald-400">{sp.duration_ms}ms</span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {subTab === 'logs' && (
        <Card>
          <h2 className="mb-4 text-base font-semibold text-white">Full Live Telemetry Logs</h2>
          <div className="space-y-2 font-mono text-xs">
            {logs.map((l: any) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/15 bg-[#090c22] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <Badge tone={l.level === 'WARN' ? 'amber' : 'emerald'}>{l.level}</Badge>
                  <span className="text-slate-400">{l.time_str}</span>
                  <span className="text-slate-200">{l.message}</span>
                </div>
                <span className="text-slate-400">{l.trace_id} • {l.latency_ms}ms</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
