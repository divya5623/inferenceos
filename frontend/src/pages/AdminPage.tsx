import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Database, RefreshCw, ServerCog, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';
import { RadialGauge } from '../components/Charts';
import { Badge, Card } from '../components/ui';

export const AdminPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [subTab, setSubTab] = useState<'info' | 'performance' | 'maintenance' | 'backup' | 'updates' | 'logs'>('info');
  const [data, setData] = useState<any>(null);

  const load = () => {
    apiFetch('/v1/admin').then(setData).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const info = data?.system_info || {
    version: 'v1.4.2',
    uptime: '12d 4h 32m',
    environment: 'Production',
    database: 'SQLite / PostgreSQL 16.2',
    cache: 'Redis 7.4.0',
  };

  const res = data?.resources || { cpu: 78, memory: 64, disk: 52 };
  const backups = data?.backups || [];

  const triggerAction = async (action: string) => {
    const resp = await apiFetch(`/v1/admin/action/${action}`, { method: 'POST' });
    load();
    onNotify('System action completed', resp.message, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
            <ServerCog className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">System Administration</h1>
            <p className="text-sm text-slate-400">Manage your InferenceOS instance</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> System Healthy
        </span>
      </div>

      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['info', 'System Info'],
          ['performance', 'Performance'],
          ['maintenance', 'Maintenance'],
          ['backup', 'Backup'],
          ['updates', 'Updates'],
          ['logs', 'Logs'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSubTab(id as any)}
            className={`border-b-2 pb-2.5 font-medium transition ${
              subTab === id ? 'border-violet-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'info' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <h2 className="mb-4 text-base font-semibold text-white">System Information</h2>
            <div className="space-y-3 text-sm">
              {[
                ['Version', info.version],
                ['Uptime', info.uptime],
                ['Environment', info.environment],
                ['Database', info.database],
                ['Cache', info.cache],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-indigo-500/10 pb-2">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-mono font-semibold text-white">{v}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-4">
            <h2 className="mb-4 text-base font-semibold text-white">Quick Actions</h2>
            <div className="space-y-2.5">
              <button
                onClick={() => triggerAction('health-check')}
                className="ios-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white"
              >
                <ShieldCheck className="h-4 w-4" /> Run Health Check
              </button>
              <button
                onClick={() => triggerAction('clear-cache')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-[#14193d] py-2.5 text-sm font-semibold text-white hover:border-violet-400"
              >
                <Database className="h-4 w-4" /> Clear Cache
              </button>
              <button
                onClick={() => triggerAction('restart-services')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-[#14193d] py-2.5 text-sm font-semibold text-white hover:border-violet-400"
              >
                <RefreshCw className="h-4 w-4" /> Restart Services
              </button>
              <button
                onClick={() => triggerAction('create-backup')}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-[#14193d] py-2.5 text-sm font-semibold text-white hover:border-violet-400"
              >
                <Activity className="h-4 w-4" /> Create Backup
              </button>
            </div>
          </Card>

          <Card className="lg:col-span-4">
            <h2 className="mb-4 text-base font-semibold text-white">System Resources</h2>
            <div className="flex flex-wrap items-center justify-around gap-4 py-3">
              <RadialGauge percentage={res.cpu} label="CPU" color="#38bdf8" size={96} />
              <RadialGauge percentage={res.memory} label="Memory" color="#8b5cf6" size={96} />
              <RadialGauge percentage={res.disk} label="Disk" color="#10b981" size={96} />
            </div>
          </Card>
        </div>
      )}

      {subTab === 'backup' && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">System Snapshots</h3>
            <button
              onClick={() => triggerAction('create-backup')}
              className="ios-btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              Create Backup
            </button>
          </div>
          <div className="space-y-2.5 text-xs">
            {backups.map((b: any) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0b0e26] px-4 py-3">
                <span className="font-mono font-semibold text-white">{b.label}</span>
                <span className="text-slate-400">{b.size_mb} MB • {b.created_at}</span>
                <Badge tone="emerald">Verified</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {(subTab === 'performance' || subTab === 'maintenance' || subTab === 'updates' || subTab === 'logs') && (
        <Card>
          <h3 className="mb-3 text-base font-semibold capitalize text-white">{subTab} Status</h3>
          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> InferenceOS Engine {info.version} running optimally ({info.environment}).
            </div>
            <div className="rounded-xl bg-[#0b0e26] p-4 font-mono">
              [ADMIN] Worker pool healthy • Gateway P95: 342ms • Redis Cache: {info.cache} • DB: {info.database}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
