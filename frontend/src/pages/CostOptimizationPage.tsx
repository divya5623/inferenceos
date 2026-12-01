import React, { useEffect, useState } from 'react';
import { Clock, Coins, DollarSign, Download, TrendingDown, TrendingUp, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { Card } from '../components/ui';

export const CostOptimizationPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [period, setPeriod] = useState('Last 30 Days');
  const [data, setData] = useState<any>(null);
  const [strategies, setStrategies] = useState({
    use_cheaper_models: true,
    enable_intelligent_caching: true,
    optimize_routing_rules: true,
    set_usage_limits: true,
  });

  useEffect(() => {
    apiFetch(`/v1/cost-optimization?period=${encodeURIComponent(period)}`)
      .then((res) => {
        setData(res);
        if (res?.strategies) setStrategies(res.strategies);
      })
      .catch(() => {});
  }, [period]);

  const kpis = data?.kpis || {
    total_cost: '$892.40',
    total_cost_delta: '15.7%',
    savings: '$243.20',
    savings_delta: '22.5%',
    cost_efficiency: '72.3%',
    avg_latency: '1.2s',
  };

  const trend = data?.cost_trend || [];
  const drivers = data?.top_drivers || [];

  const handleSave = async () => {
    await apiFetch('/v1/cost-optimization', {
      method: 'PUT',
      body: JSON.stringify(strategies),
    });
    onNotify('Optimization strategy updated', 'Routing & budget guardrails applied', 'success');
  };

  const downloadReport = () => {
    const blob = new Blob([JSON.stringify({ period, kpis, strategies, drivers }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inferenceos-cost-optimization-report.json';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Report downloaded', 'Cost optimization report saved', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-500/20 p-2.5 text-amber-300">
            <Coins className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Cost Optimization</h1>
            <p className="text-sm text-slate-400">Minimize costs while maintaining performance</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0e122d] px-3 py-2 text-xs text-slate-200"
          >
            <option>Last 30 Days</option>
            <option>Last 90 Days</option>
          </select>
          <button
            onClick={downloadReport}
            className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Download Report
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-300">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{kpis.total_cost}</div>
            <div className="flex items-center gap-1 text-xs text-emerald-400">
              Total Cost <TrendingDown className="h-3.5 w-3.5" /> {kpis.total_cost_delta}
            </div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-violet-500/20 p-3 text-violet-300">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{kpis.savings}</div>
            <div className="flex items-center gap-1 text-xs text-emerald-400">
              Savings <TrendingUp className="h-3.5 w-3.5" /> {kpis.savings_delta}
            </div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-sky-500/20 p-3 text-sky-300">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{kpis.cost_efficiency}</div>
            <div className="text-xs text-slate-400">Cost Efficiency</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-amber-500/20 p-3 text-amber-300">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{kpis.avg_latency}</div>
            <div className="text-xs text-slate-400">Avg Latency</div>
          </div>
        </Card>
      </div>

      {/* Bottom 3 Columns */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="flex flex-col justify-between lg:col-span-4">
          <div>
            <h2 className="mb-4 text-base font-semibold text-white">Optimization Strategies</h2>
            <div className="space-y-3 text-sm">
              {[
                ['use_cheaper_models', 'Use cheaper models for simple tasks'],
                ['enable_intelligent_caching', 'Enable intelligent caching'],
                ['optimize_routing_rules', 'Optimize routing rules'],
                ['set_usage_limits', 'Set usage limits per model'],
              ].map(([key, label]) => (
                <label key={key} className="flex cursor-pointer items-center gap-3 text-slate-200">
                  <input
                    type="checkbox"
                    checked={(strategies as any)[key]}
                    onChange={(e) =>
                      setStrategies((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="h-4 w-4 accent-violet-600"
                  />
                  <span className="text-xs sm:text-sm">{label}</span>
                </label>
              ))}
            </div>
          </div>
          <button
            onClick={handleSave}
            className="ios-btn-primary mt-6 w-full rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            Update Strategy
          </button>
        </Card>

        <Card className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Cost Trend</h2>
            <div className="flex items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Cost
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Savings
              </span>
            </div>
          </div>
          <AreaLineChart
            data={trend}
            xKey="date"
            series={[
              { key: 'cost', label: 'Cost', color: '#8b5cf6' },
              { key: 'savings', label: 'Savings', color: '#10b981' },
            ]}
            yLabels={['$0', '$500', '$1k', '$1.5k']}
            valuePrefix="$"
            height={195}
          />
        </Card>

        <Card className="lg:col-span-3">
          <h2 className="mb-4 text-base font-semibold text-white">Top Cost Drivers</h2>
          <div className="space-y-4">
            {drivers.map((d: any) => (
              <div key={d.name}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{d.name}</span>
                  <span className="font-mono text-slate-300">{d.pct}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${d.color}`}
                    style={{ width: `${d.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
