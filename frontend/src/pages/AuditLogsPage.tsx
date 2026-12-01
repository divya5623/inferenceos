import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { apiFetch } from '../api';
import { Badge, Card, Modal } from '../components/ui';

export const AuditLogsPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [period, setPeriod] = useState('Last 30 Days');
  const [eventFilter, setEventFilter] = useState('All Events');
  const [userFilter, setUserFilter] = useState('All Users');
  const [resourceFilter, setResourceFilter] = useState('All Resources');
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const load = () => {
    const q = new URLSearchParams({
      event: eventFilter,
      user: userFilter,
      resource: resourceFilter,
    });
    apiFetch(`/v1/audit-logs?${q.toString()}`).then(setLogs).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [eventFilter, userFilter, resourceFilter]);

  const handleExport = async () => {
    const csv = await apiFetch('/v1/audit-logs/export?format=csv');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inferenceos-audit-logs.csv';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Logs exported', 'CSV downloaded successfully', 'success');
  };

  const uniqueEvents = ['All Events', ...Array.from(new Set(logs.map((l) => l.event)))];
  const uniqueUsers = ['All Users', ...Array.from(new Set(logs.map((l) => l.user)))];
  const uniqueResources = ['All Resources', ...Array.from(new Set(logs.map((l) => l.resource)))];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
          <p className="mt-1 text-sm text-slate-400">Track all platform activities and changes</p>
        </div>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-xl border border-indigo-500/25 bg-[#0e122d] px-3.5 py-2 text-xs font-medium text-slate-200"
        >
          <option>Last 30 Days</option>
          <option>Last 7 Days</option>
          <option>Last 24 Hours</option>
        </select>
      </div>

      {/* Filters + Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0d112b] px-3 py-2 text-xs text-slate-200"
          >
            {uniqueEvents.map((ev) => (
              <option key={ev} value={ev}>
                {ev}
              </option>
            ))}
          </select>
          <select
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0d112b] px-3 py-2 text-xs text-slate-200"
          >
            {uniqueUsers.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <select
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
            className="rounded-xl border border-indigo-500/25 bg-[#0d112b] px-3 py-2 text-xs text-slate-200"
          >
            {uniqueResources.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleExport}
          className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Export Logs
        </button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                <th className="py-2.5 pr-4">Time</th>
                <th className="py-2.5 pr-4">Event</th>
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Resource</th>
                <th className="py-2.5 pr-4">IP Address</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-500/10">
              {logs.map((l) => (
                <tr
                  key={l.id}
                  onClick={() => setSelectedLog(l)}
                  className="cursor-pointer transition hover:bg-white/[0.03]"
                >
                  <td className="py-3 pr-4 text-xs text-slate-300">{l.time_str}</td>
                  <td className="py-3 pr-4 font-semibold text-white">{l.event}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-300">{l.user}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-sky-300">{l.resource}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-400">{l.ip_address}</td>
                  <td className="py-3">
                    <Badge tone={l.status === 'Success' ? 'emerald' : 'rose'}>{l.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400">
          <button onClick={() => setPage(Math.max(1, page - 1))} className="rounded-lg p-1 hover:bg-white/10">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              onClick={() => setPage(n)}
              className={`h-7 w-7 rounded-lg font-semibold ${
                page === n ? 'bg-violet-600 text-white' : 'hover:bg-white/10'
              }`}
            >
              {n}
            </button>
          ))}
          <span>...</span>
          <button onClick={() => setPage(10)} className="h-7 w-7 rounded-lg hover:bg-white/10">
            10
          </button>
          <button onClick={() => setPage(page + 1)} className="rounded-lg p-1 hover:bg-white/10">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </Card>

      <Modal open={!!selectedLog} title="Audit Trace Payload" onClose={() => setSelectedLog(null)}>
        {selectedLog && (
          <pre className="overflow-x-auto rounded-xl border border-indigo-500/20 bg-[#080b1e] p-4 font-mono text-xs text-slate-200">
            {selectedLog.trace_json || JSON.stringify(selectedLog, null, 2)}
          </pre>
        )}
      </Modal>
    </div>
  );
};
