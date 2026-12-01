import React, { useEffect, useState } from 'react';
import { Download, Play } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { Badge, Card, SelectField } from '../components/ui';

export const BenchmarkingPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [subTab, setSubTab] = useState<'benchmarks' | 'evaluations' | 'reports'>('benchmarks');
  const [testType, setTestType] = useState('Concurrent Load');
  const [users, setUsers] = useState('1000');
  const [duration, setDuration] = useState('5 min');
  const [running, setRunning] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const loadHistory = () => {
    apiFetch('/v1/benchmark/results').then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const latest = history[0] || {
    throughput: 842,
    avg_latency: 387,
    error_rate: 0.12,
    cache_hit_rate: 89.7,
    series: [
      { time: '0m', throughput: 540, latency: 290 },
      { time: '1m', throughput: 680, latency: 325 },
      { time: '2m', throughput: 790, latency: 360 },
      { time: '3m', throughput: 860, latency: 410 },
      { time: '4m', throughput: 830, latency: 395 },
      { time: '5m', throughput: 842, latency: 387 },
    ],
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      await apiFetch('/v1/benchmark/run', {
        method: 'POST',
        body: JSON.stringify({ test_type: testType, users: Number(users), duration }),
      });
      await loadHistory();
      onNotify('Benchmark completed', `${testType} (${users} users, ${duration}) finished`, 'success');
    } catch (e: any) {
      onNotify('Benchmark failed', e.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  const downloadReport = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inferenceos-benchmark-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Benchmarking &amp; Evaluation</h1>
        <p className="mt-1 text-sm text-slate-400">Compare performance across models and strategies</p>
      </div>

      <div className="flex gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['benchmarks', 'Benchmarks'],
          ['evaluations', 'Evaluations'],
          ['reports', 'Reports'],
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

      {subTab === 'benchmarks' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-4">
            <div className="space-y-4">
              <SelectField
                label="Test Type"
                value={testType}
                options={['Concurrent Load', 'Spike Stress', 'Sustained Soak', 'Cold Start']}
                onChange={setTestType}
              />
              <SelectField
                label="Users"
                value={users}
                options={['250', '500', '1000', '2500', '5000']}
                onChange={setUsers}
              />
              <SelectField
                label="Duration"
                value={duration}
                options={['1 min', '5 min', '15 min', '30 min']}
                onChange={setDuration}
              />
              <button
                onClick={handleRun}
                disabled={running}
                className="ios-btn-primary mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white"
              >
                <Play className="h-4 w-4 fill-current" />
                {running ? 'Running Benchmark...' : 'Run Benchmark'}
              </button>
            </div>
          </Card>

          <div className="space-y-5 lg:col-span-8">
            <Card>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-white">Throughput vs Latency</h2>
                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Throughput (req/s)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Latency (ms)
                  </span>
                </div>
              </div>
              <AreaLineChart
                data={latest.series}
                xKey="time"
                series={[
                  { key: 'throughput', label: 'Throughput (req/s)', color: '#38bdf8' },
                  { key: 'latency', label: 'Latency (ms)', color: '#a855f7' },
                ]}
                yLabels={['0', '350', '700', '1k']}
                height={180}
              />
            </Card>

            <Card>
              <h3 className="mb-4 text-sm font-semibold text-slate-300">Results Summary</h3>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-slate-400">Throughput</div>
                  <div className="mt-1 text-xl font-bold text-white">{latest.throughput} req/s</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Avg Latency</div>
                  <div className="mt-1 text-xl font-bold text-white">{latest.avg_latency} ms</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Error Rate</div>
                  <div className="mt-1 text-xl font-bold text-emerald-400">{latest.error_rate}%</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Cache Hit Rate</div>
                  <div className="mt-1 text-xl font-bold text-sky-400">{latest.cache_hit_rate}%</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      )}

      {subTab === 'evaluations' && (
        <Card>
          <h3 className="mb-3 text-base font-semibold text-white">Strategy Comparison Matrix</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                  <th className="py-2">Strategy</th>
                  <th className="py-2">Throughput</th>
                  <th className="py-2">Avg Latency</th>
                  <th className="py-2">Cost / 1K req</th>
                  <th className="py-2">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-500/10 text-slate-200">
                <tr>
                  <td className="py-3 font-semibold text-white">Cost Optimized</td>
                  <td className="py-3 font-mono">842 req/s</td>
                  <td className="py-3 font-mono">342 ms</td>
                  <td className="py-3 font-mono text-emerald-400">$1.42</td>
                  <td className="py-3"><Badge tone="emerald">94.8%</Badge></td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Performance First</td>
                  <td className="py-3 font-mono">1,120 req/s</td>
                  <td className="py-3 font-mono">248 ms</td>
                  <td className="py-3 font-mono text-amber-300">$2.18</td>
                  <td className="py-3"><Badge tone="sky">93.9%</Badge></td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Balanced (Default)</td>
                  <td className="py-3 font-mono">915 req/s</td>
                  <td className="py-3 font-mono">310 ms</td>
                  <td className="py-3 font-mono text-emerald-400">$1.75</td>
                  <td className="py-3"><Badge tone="violet">95.6%</Badge></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {subTab === 'reports' && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Historical Benchmark Runs</h3>
            <button
              onClick={downloadReport}
              className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON Report
            </button>
          </div>
          <div className="space-y-2">
            {history.map((h, i) => (
              <div key={h.id || i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-4 py-3 text-xs">
                <span className="font-semibold text-white">{h.test_type} ({h.users} users)</span>
                <span className="font-mono text-sky-300">{h.throughput} req/s</span>
                <span className="font-mono text-slate-300">{h.avg_latency} ms</span>
                <span className="text-slate-400">{h.created_at}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
