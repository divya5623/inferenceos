import React, { useEffect, useState } from 'react';
import { Activity, Download, Search } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { Badge, Card } from '../components/ui';

export const TracingPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [query, setQuery] = useState('');
  const [windowRange, setWindowRange] = useState('Last 1 Hour');
  const [data, setData] = useState<any>(null);
  const [selectedId, setSelectedId] = useState<string>('req_78492f');

  useEffect(() => {
    apiFetch(`/v1/tracing?q=${encodeURIComponent(query)}`).then(setData).catch(() => {});
  }, [query]);

  const traces = data?.traces || [];
  const selected = traces.find((t: any) => t.request_id === selectedId) || traces[0];
  const trend = data?.latency_trend || [];

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(selected || traces, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selected?.request_id || 'traces'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Trace exported', `${selected?.request_id || 'All traces'} saved as JSON`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Request Tracing</h1>
            <p className="text-sm text-slate-400">Trace every step of your request journey</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={windowRange}
            onChange={(e) => setWindowRange(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0e122d] px-3 py-2 text-xs text-slate-200"
          >
            <option>Last 1 Hour</option>
            <option>Last 24 Hours</option>
            <option>Last 7 Days</option>
          </select>
          <button
            onClick={handleExport}
            className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Download className="h-3.5 w-3.5" /> Export Trace
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Search + Table + Latency Trend */}
        <div className="space-y-5 lg:col-span-8">
          <Card>
            <div className="relative mb-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Request ID..."
                className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] py-2 pr-4 pl-10 text-sm text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                    <th className="py-2 pr-4">Request ID</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Latency</th>
                    <th className="py-2 pr-4">Model</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-500/10">
                  {traces.map((t: any) => {
                    const isSel = selected?.request_id === t.request_id;
                    return (
                      <tr
                        key={t.request_id}
                        onClick={() => setSelectedId(t.request_id)}
                        className={`cursor-pointer transition ${
                          isSel ? 'bg-violet-500/15' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3 pr-4 font-mono text-xs font-semibold text-white">{t.request_id}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={t.status === 'Success' ? 'emerald' : 'rose'}>● {t.status}</Badge>
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-slate-200">{t.latency_label}</td>
                        <td className="py-3 pr-4 text-xs text-slate-200">{t.model}</td>
                        <td className="py-3 font-mono text-xs text-slate-400">{t.time_str}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Request Latency Trend</h2>
              <Badge tone="violet">Peak: 856ms</Badge>
            </div>
            <AreaLineChart
              data={trend}
              xKey="time"
              series={[{ key: 'latency', label: 'Latency', color: '#8b5cf6' }]}
              yLabels={['0ms', '1s', '2s', '3s']}
              valueSuffix="ms"
              height={165}
            />
          </Card>
        </div>

        {/* Right: Trace Details Timeline */}
        <Card className="lg:col-span-4">
          <h2 className="mb-4 text-base font-semibold text-white">Trace Details</h2>
          {selected && (
            <>
              <div className="mb-5 flex items-center justify-between rounded-xl border border-indigo-500/20 bg-[#0b0e26] px-3.5 py-2.5">
                <span className="font-mono text-sm font-bold text-white">{selected.request_id}</span>
                <Badge tone={selected.status === 'Success' ? 'emerald' : 'rose'}>{selected.status}</Badge>
              </div>
              <div className="space-y-4 border-l-2 border-indigo-500/30 pl-4">
                {selected.steps.map((st: any, idx: number) => (
                  <div key={idx} className="relative">
                    <span
                      className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ${
                        st.tone === 'emerald'
                          ? 'bg-emerald-400'
                          : st.tone === 'amber'
                          ? 'bg-amber-400'
                          : st.tone === 'violet'
                          ? 'bg-violet-400'
                          : 'bg-sky-400'
                      }`}
                    />
                    <div className="text-xs font-semibold text-white">{st.step}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">{st.time}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
