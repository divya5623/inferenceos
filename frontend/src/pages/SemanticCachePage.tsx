import React, { useEffect, useState } from 'react';
import { Clock, Database, HardDrive, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { Badge, Card, SelectField, Toggle } from '../components/ui';

export const SemanticCachePage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [data, setData] = useState<any>(null);
  const [cfg, setCfg] = useState({
    enabled: true,
    auto_invalidation: true,
    ttl_hours: 24,
    hit_rate: 92.5,
    entries_label: '2.4M',
    avg_lookup_ms: 8.3,
    used_gb: 342,
  });

  const load = () => {
    apiFetch('/v1/semantic-cache')
      .then((res) => {
        setData(res);
        if (res?.config) setCfg(res.config);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const chart = data?.insights_chart || [];

  const handleSave = async () => {
    await apiFetch('/v1/semantic-cache', {
      method: 'PUT',
      body: JSON.stringify({
        enabled: cfg.enabled,
        auto_invalidation: cfg.auto_invalidation,
        ttl_hours: Number(cfg.ttl_hours),
      }),
    });
    onNotify('Semantic Cache saved', `TTL set to ${cfg.ttl_hours} hours`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Semantic Cache</h1>
            <p className="text-sm text-slate-400">Store and reuse intelligent responses</p>
          </div>
        </div>
        <button
          onClick={() => {
            load();
            onNotify('Cache Stats refreshed', `${cfg.hit_rate}% hit rate`, 'info');
          }}
          className="ios-btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white"
        >
          Cache Stats
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-300">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{cfg.hit_rate}%</div>
            <div className="text-xs text-emerald-400">Hit Rate ↑ 2.1%</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-sky-500/20 p-3 text-sky-300">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{cfg.entries_label}</div>
            <div className="text-xs text-emerald-400">Entries ↑ 12%</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-violet-500/20 p-3 text-violet-300">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{cfg.avg_lookup_ms}ms</div>
            <div className="text-xs text-slate-400">Avg Lookup</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-amber-500/20 p-3 text-amber-300">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{cfg.used_gb} GB</div>
            <div className="text-xs text-slate-400">Used</div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Cache Insights</h2>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Hits
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Misses
              </span>
              <Badge tone="violet">{cfg.hit_rate}%</Badge>
            </div>
          </div>
          <AreaLineChart
            data={chart}
            xKey="time"
            series={[
              { key: 'hits', label: 'Hits', color: '#8b5cf6' },
              { key: 'misses', label: 'Misses', color: '#38bdf8' },
            ]}
            yLabels={['0%', '50%', '75%', '100%']}
            valueSuffix="%"
            height={210}
          />
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-4">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-white">Cache Configuration</h2>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-200">Enable Semantic Cache</span>
              <Toggle checked={cfg.enabled} onChange={(v) => setCfg({ ...cfg, enabled: v })} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-200">Auto Invalidation</span>
              <Toggle
                checked={cfg.auto_invalidation}
                onChange={(v) => setCfg({ ...cfg, auto_invalidation: v })}
              />
            </div>
            <SelectField
              label="TTL (Hours)"
              value={String(cfg.ttl_hours)}
              options={['1', '6', '12', '24', '48', '72']}
              onChange={(val) => setCfg({ ...cfg, ttl_hours: Number(val) })}
            />
          </div>
          <button
            onClick={handleSave}
            className="ios-btn-primary mt-6 w-full rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            Save Configuration
          </button>
        </Card>
      </div>
    </div>
  );
};
