import React, { useEffect, useState } from 'react';
import { Activity, ArrowRight, CheckCircle2, DollarSign, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { IsometricServerIllustration, ProviderLogo } from '../components/Illustrations';
import { Card } from '../components/ui';
import { PageId } from '../types';

export const DashboardPage: React.FC<{
  onNavigate: (page: PageId) => void;
}> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/v1/dashboard').then(setData).catch(() => {});
  }, []);

  const kpis = data?.kpis || {
    total_requests: 248500,
    total_requests_delta: '12.9%',
    avg_latency_ms: 342,
    avg_latency_delta: '8.3%',
    estimated_cost: 892.4,
    estimated_cost_delta: '15.7%',
    success_rate: 99.2,
    success_rate_delta: '0.1%',
  };

  const trends = data?.request_trends || [
    { time: '12AM', total: 42000, successful: 41600 },
    { time: '4AM', total: 56000, successful: 55400 },
    { time: '8AM', total: 91000, successful: 90200 },
    { time: '12PM', total: 124000, successful: 123000 },
    { time: '4PM', total: 115000, successful: 114100 },
    { time: '8PM', total: 132000, successful: 131000 },
  ];

  const providers = data?.provider_health || [
    { id: 'openai', name: 'OpenAI', uptime: 99.8 },
    { id: 'anthropic', name: 'Anthropic', uptime: 99.1 },
    { id: 'google', name: 'Google Gemini', uptime: 98.7 },
  ];

  const formatReq = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}K` : String(n));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="ios-hero-gradient relative overflow-hidden rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome to InferenceOS
            </h1>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              Intelligent AI Inference Routing, Reliability and Optimization
            </p>
          </div>
          <IsometricServerIllustration className="h-32 w-44 shrink-0 self-center sm:h-36 sm:w-52" />
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Total Requests</div>
            <div className="mt-0.5 text-2xl font-bold text-white">{formatReq(kpis.total_requests)}</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5" /> {kpis.total_requests_delta}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Avg Latency</div>
            <div className="mt-0.5 text-2xl font-bold text-white">{kpis.avg_latency_ms}ms</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-400">
              <TrendingDown className="h-3.5 w-3.5" /> {kpis.avg_latency_delta}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-300">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Estimated Cost</div>
            <div className="mt-0.5 text-2xl font-bold text-white">${Number(kpis.estimated_cost).toFixed(2)}</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-violet-300">
              <TrendingDown className="h-3.5 w-3.5" /> {kpis.estimated_cost_delta}
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-300">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-400">Success Rate</div>
            <div className="mt-0.5 text-2xl font-bold text-white">{kpis.success_rate}%</div>
            <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-emerald-400">
              <TrendingUp className="h-3.5 w-3.5" /> {kpis.success_rate_delta}
            </div>
          </div>
        </Card>
      </div>

      {/* Bottom Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-white">Request Trends (Last 24h)</h2>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Total Requests
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Successful
              </span>
            </div>
          </div>
          <AreaLineChart
            data={trends}
            xKey="time"
            series={[
              { key: 'total', label: 'Total Requests', color: '#38bdf8' },
              { key: 'successful', label: 'Successful', color: '#10b981' },
            ]}
            yLabels={['0', '50K', '100K', '150K']}
            height={210}
          />
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Provider Health</h2>
              <button
                onClick={() => onNavigate('provider-health')}
                className="flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
              >
                View Details <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-5">
              {providers.map((p: any, idx: number) => {
                const label = p.name === 'Google' ? 'Google Gemini' : p.name;
                const barColor =
                  idx === 2 || p.uptime < 99.0
                    ? 'from-amber-400 to-orange-500'
                    : 'from-emerald-400 to-teal-500';
                return (
                  <div key={p.id || p.name} className="flex items-center gap-3">
                    <ProviderLogo provider={p.name} className="h-8 w-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">{label}</span>
                        <span className="font-mono font-semibold text-white">{p.uptime}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${barColor}`}
                          style={{ width: `${p.uptime}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between rounded-xl border border-indigo-500/20 bg-[#0b0e25] px-4 py-3 text-xs">
            <span className="text-slate-400">Active Smart Router</span>
            <button
              onClick={() => onNavigate('playground')}
              className="font-semibold text-violet-300 hover:text-white"
            >
              Open AI Playground →
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};
