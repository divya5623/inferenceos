import React, { useEffect, useState } from 'react';
import { Clock, DollarSign, TrendingUp, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart, DonutChart, RadialGauge } from '../components/Charts';
import { Card } from '../components/ui';

export const AnalyticsPage: React.FC = () => {
  const [range, setRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/v1/analytics?range=${range}`).then(setData).catch(() => {});
  }, [range]);

  const latencyTrend = data?.latency_trend || [
    { label: '12AM', latency: 260 },
    { label: '6AM', latency: 345 },
    { label: '12PM', latency: 380 },
    { label: '6PM', latency: 395 },
  ];

  const costTrend = data?.cost_trend || [
    { label: '12AM', cost: 42 },
    { label: '6AM', cost: 55 },
    { label: '12PM', cost: 68 },
    { label: '6PM', cost: 79 },
  ];

  const usage = (data?.provider_usage || [
    { name: 'OpenAI', usage_pct: 42.5 },
    { name: 'Anthropic', usage_pct: 38.7 },
    { name: 'Google', usage_pct: 18.8 },
  ]).map((u: any, idx: number) => ({
    name: u.name,
    value: u.usage_pct,
    color: idx === 0 ? '#38bdf8' : idx === 1 ? '#10b981' : '#f59e0b',
  }));

  const cachePerf = data?.cache_performance || { hit_rate: 87.3, hit_delta: '2.1%', efficiency_delta: '2.1%' };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="mt-1 text-sm text-slate-400">Deep insights into your AI infrastructure performance</p>
        </div>

        <div className="inline-flex rounded-xl border border-indigo-500/25 bg-[#0c1028] p-1">
          {(['1h', '24h', '7d', '30d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                range === r ? 'bg-violet-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Top Row: Latency Trend, Cost Trend, Key Insights */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <h2 className="mb-3 text-base font-semibold text-white">Latency Trend</h2>
          <AreaLineChart
            data={latencyTrend}
            xKey="label"
            series={[{ key: 'latency', label: 'Avg Latency', color: '#38bdf8' }]}
            yLabels={['0ms', '200ms', '350ms', '500ms']}
            valueSuffix="ms"
            height={175}
          />
        </Card>

        <Card className="lg:col-span-4">
          <h2 className="mb-3 text-base font-semibold text-white">Cost Trend</h2>
          <AreaLineChart
            data={costTrend}
            xKey="label"
            series={[{ key: 'cost', label: 'Hourly Cost', color: '#8b5cf6' }]}
            yLabels={['$0', '$30', '$60', '$100']}
            valuePrefix="$"
            height={175}
          />
        </Card>

        <Card className="lg:col-span-4">
          <h2 className="mb-4 text-base font-semibold text-white">Key Insights</h2>
          <div className="space-y-3.5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
              <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300">
                <DollarSign className="h-4 w-4" />
              </div>
              <div className="text-xs leading-relaxed text-slate-200">
                Cost reduced by <span className="font-semibold text-emerald-400">18.7%</span> compared to last week
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-sky-500/20 bg-sky-500/5 p-3">
              <div className="rounded-lg bg-sky-500/20 p-2 text-sky-300">
                <Clock className="h-4 w-4" />
              </div>
              <div className="text-xs leading-relaxed text-slate-200">
                Latency improved by <span className="font-semibold text-sky-400">23.4%</span>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-violet-500/20 bg-violet-500/5 p-3">
              <div className="rounded-lg bg-violet-500/20 p-2 text-violet-300">
                <Zap className="h-4 w-4" />
              </div>
              <div className="text-xs leading-relaxed text-slate-200">
                Cache hit rate is <span className="font-semibold text-violet-300">{cachePerf.hit_rate}%</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Provider Usage & Cache Performance */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-white">Provider Usage</h2>
          <DonutChart items={usage} centerLabel="100%" centerSub="Traffic" />
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-white">Cache Performance</h2>
          <div className="flex flex-wrap items-center gap-8">
            <RadialGauge percentage={cachePerf.hit_rate} label="Hit Rate" color="#10b981" size={124} />
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-base font-semibold text-emerald-400">
                <TrendingUp className="h-5 w-5" /> {cachePerf.hit_delta}
                <span className="text-xs font-normal text-slate-400">Hit Rate Gain</span>
              </div>
              <div className="flex items-center gap-2 text-base font-semibold text-emerald-400">
                <TrendingUp className="h-5 w-5" /> {cachePerf.efficiency_delta}
                <span className="text-xs font-normal text-slate-400">Latency Saved</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
