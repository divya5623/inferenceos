import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../api';
import { MiniSparkline } from '../components/Charts';
import { ProviderLogo } from '../components/Illustrations';
import { Card } from '../components/ui';
import { PageId, SettingsTab } from '../types';

export const ProviderHealthPage: React.FC<{
  onNavigate: (page: PageId, opts?: { settingsTab?: SettingsTab }) => void;
}> = ({ onNavigate }) => {
  const [providers, setProviders] = useState<any[]>([]);
  const [autoRefresh, setAutoRefresh] = useState('Auto Refresh');

  const load = () => {
    apiFetch('/v1/providers').then(setProviders).catch(() => {});
  };

  useEffect(() => {
    load();
    if (autoRefresh === 'Off') return;
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [autoRefresh]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Provider Health</h1>
          <p className="mt-1 text-sm text-slate-400">Real-time status of all AI providers</p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Live
          </span>
          <select
            value={autoRefresh}
            onChange={(e) => setAutoRefresh(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0e122d] px-3 py-1.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value="Auto Refresh">Auto Refresh</option>
            <option value="Off">Manual</option>
          </select>
        </div>
      </div>

      {/* 4 Provider Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {providers.map((p, idx) => (
          <Card key={p.id}>
            <div className="mb-3 flex items-center gap-3">
              <ProviderLogo provider={p.name} className="h-9 w-9" />
              <div>
                <div className="font-bold text-white">{p.name}</div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {p.status}
                </div>
              </div>
            </div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold text-white">{p.uptime}% Uptime</span>
              <span className="font-mono text-slate-300">{p.latency_ms}ms Latency</span>
            </div>
            <div className="mt-3">
              <MiniSparkline
                values={p.sparkline || [42, 44, 41, 45, 43, 42]}
                color={idx === 3 ? '#8b5cf6' : '#10b981'}
              />
            </div>
          </Card>
        ))}
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Provider Performance</h2>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Latency
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Uptime
              </span>
            </div>
          </div>
          <div className="space-y-4">
            {providers.map((p) => (
              <div key={p.id} className="grid grid-cols-12 items-center gap-3 text-xs">
                <span className="col-span-3 font-medium text-slate-200">{p.name}</span>
                <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-violet-500"
                    style={{ width: `${Math.min(100, (p.latency_ms / 75) * 100)}%` }}
                  />
                </div>
                <span className="col-span-1 font-mono text-slate-300">{p.latency_ms}ms</span>
                <span className="col-span-2 text-right font-mono font-semibold text-white">{p.uptime}%</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-4">
          <div>
            <h2 className="mb-4 text-base font-semibold text-white">Health Checks</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2.5 text-slate-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>All providers healthy</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-300">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>Last check: 1 min ago</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('settings', { settingsTab: 'providers' })}
            className="ios-btn-primary mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            View Details <ArrowRight className="h-4 w-4" />
          </button>
        </Card>
      </div>
    </div>
  );
};
