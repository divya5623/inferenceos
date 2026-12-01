import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  Plus,
  Search,
  Sparkles,
  User,
  Workflow as WorkflowIcon,
} from 'lucide-react';
import { apiFetch } from '../api';
import { Badge, Card, Modal, Toggle } from '../components/ui';
import { PageId } from '../types';

export const WorkflowPage: React.FC<{
  onNavigate: (page: PageId) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNavigate, onNotify }) => {
  const [subTab, setSubTab] = useState<'my' | 'templates' | 'executions' | 'schedules'>('my');
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('wf1');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  const load = () => {
    apiFetch('/v1/workflows')
      .then((rows) => {
        setWorkflows(rows);
        if (rows.length && !rows.some((r: any) => r.id === selectedId)) {
          setSelectedId(rows[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const active = workflows.find((w) => w.id === selectedId) || workflows[0];

  const toggleFlag = async (field: 'auto_retry' | 'fallback_enabled' | 'cache_results', val: boolean) => {
    if (!active) return;
    setWorkflows((prev) => prev.map((w) => (w.id === active.id ? { ...w, [field]: val } : w)));
    await apiFetch(`/v1/workflows/${active.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: val }),
    });
    onNotify('Workflow updated', `${active.name} configuration saved`, 'info');
  };

  const handleRunWorkflow = async () => {
    if (!active) return;
    const res = await apiFetch(`/v1/workflows/${active.id}/run`, { method: 'POST' });
    load();
    onNotify('Workflow executed', `${active.name} completed in ${res.latency_ms}ms`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
            <WorkflowIcon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Workflow Automation</h1>
            <p className="text-sm text-slate-400">Automate complex AI workflows and save time</p>
          </div>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> New Workflow
        </button>
      </div>

      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['my', 'My Workflows'],
          ['templates', 'Templates'],
          ['executions', 'Executions'],
          ['schedules', 'Schedules'],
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

      {(subTab === 'my' || subTab === 'templates') && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Workflow List */}
          <div className="space-y-3 lg:col-span-3">
            <button
              onClick={() => setCreateOpen(true)}
              className="ios-btn-primary flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Create Workflow
            </button>

            <div className="space-y-2.5">
              {workflows.map((w) => {
                const isSelected = active?.id === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => setSelectedId(w.id)}
                    className={`ios-card w-full rounded-2xl p-3.5 text-left transition ${
                      isSelected ? 'border-violet-500/70 ring-1 ring-violet-500/50' : 'hover:border-indigo-400/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-sky-300">
                        <Layers className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-white">{w.name}</div>
                        <div className="text-xs text-emerald-400">{w.status}</div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Center Visual Flowchart */}
          <Card className="flex flex-col items-center justify-center py-6 lg:col-span-6">
            <div className="flex w-full max-w-md flex-col items-center gap-3">
              <div className="flex items-center gap-2 rounded-xl border border-sky-500/35 bg-[#0c112b] px-5 py-2.5 text-xs font-semibold text-white shadow">
                <User className="h-4 w-4 text-sky-400" /> User Request
              </div>
              <div className="h-4 w-0.5 bg-indigo-500/40" />
              <div className="flex items-center gap-2 rounded-xl border border-indigo-500/35 bg-[#0c112b] px-5 py-2.5 text-xs font-semibold text-white shadow">
                <Search className="h-4 w-4 text-indigo-300" /> Analyze Task
              </div>
              <div className="h-4 w-0.5 bg-violet-500/40" />
              <div className="ios-btn-primary flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold text-white">
                <GitBranch className="h-4 w-4" /> Route Intelligently
              </div>

              {/* 3-branch connector */}
              <div className="grid w-full grid-cols-3 gap-2.5 pt-2">
                <div className="rounded-xl border border-sky-500/30 bg-[#0b0e26] p-3 text-center">
                  <div className="text-xs font-bold text-white">GPT-4o</div>
                  <div className="mt-0.5 text-[11px] text-sky-300">(Fast)</div>
                </div>
                <div className="rounded-xl border border-violet-500/30 bg-[#0b0e26] p-3 text-center">
                  <div className="text-xs font-bold text-white">Claude 3.5</div>
                  <div className="mt-0.5 text-[11px] text-violet-300">(Balanced)</div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-[#0b0e26] p-3 text-center">
                  <div className="text-xs font-bold text-white">Gemini 1.5</div>
                  <div className="mt-0.5 text-[11px] text-emerald-300">(Cost-Save)</div>
                </div>
              </div>

              <div className="h-4 w-0.5 bg-emerald-500/40" />
              <button
                onClick={handleRunWorkflow}
                className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-6 py-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
              >
                <CheckCircle2 className="h-4 w-4" /> Return Response (Run Test)
              </button>
            </div>
          </Card>

          {/* Right Workflow Details */}
          {active && (
            <Card className="flex flex-col justify-between lg:col-span-3">
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-white">Workflow Details</h2>
                  <div className="mt-2 font-semibold text-white">{active.name}</div>
                  <div className="mt-1">
                    <Badge tone="emerald">{active.status}</Badge>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{active.description}</p>
                </div>

                <div className="space-y-3 border-t border-indigo-500/15 pt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200">Auto Retry</span>
                    <Toggle checked={active.auto_retry} onChange={(v) => toggleFlag('auto_retry', v)} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200">Fallback Enabled</span>
                    <Toggle checked={active.fallback_enabled} onChange={(v) => toggleFlag('fallback_enabled', v)} />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200">Cache Results</span>
                    <Toggle checked={active.cache_results} onChange={(v) => toggleFlag('cache_results', v)} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-indigo-500/15 pt-4 text-xs">
                  <div>
                    <div className="text-slate-400">Last Run</div>
                    <div className="mt-0.5 font-semibold text-white">{active.last_run}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Success Rate</div>
                    <div className="mt-0.5 font-mono font-bold text-emerald-400">{active.success_rate}%</div>
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-2">
                <button
                  onClick={handleRunWorkflow}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-[#14193d] py-2 text-xs font-semibold text-white hover:border-violet-400"
                >
                  <Play className="h-3.5 w-3.5 fill-current" /> Execute Now
                </button>
                <button
                  onClick={() => onNavigate('observability')}
                  className="ios-btn-primary flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-white"
                >
                  View Logs <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Card>
          )}
        </div>
      )}

      {subTab === 'executions' && (
        <Card>
          <h3 className="mb-3 text-base font-semibold text-white">Recent Workflow Executions</h3>
          <div className="space-y-2.5 text-xs">
            {workflows.map((w) => (
              <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0b0e26] px-4 py-3">
                <span className="font-semibold text-white">{w.name}</span>
                <span className="text-slate-400">Last run: {w.last_run}</span>
                <Badge tone="emerald">Success {w.success_rate}%</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {subTab === 'schedules' && (
        <Card>
          <h3 className="mb-3 text-base font-semibold text-white">Scheduled Automations</h3>
          <div className="space-y-2.5 text-xs">
            {[
              { name: 'Daily Cost Digest & Routing Sync', cron: '0 8 * * *', next: 'Tomorrow 08:00' },
              { name: 'Nightly Model Benchmark Suite', cron: '0 2 * * *', next: 'Tonight 02:00' },
            ].map((s) => (
              <div key={s.name} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0b0e26] px-4 py-3">
                <span className="font-semibold text-white">{s.name}</span>
                <code className="font-mono text-sky-300">{s.cron}</code>
                <span className="text-slate-400">{s.next}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={createOpen} title="Create New Workflow" onClose={() => setCreateOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Workflow Name (e.g. Support Triage Pipeline)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe what this workflow automates..."
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] p-3 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setCreateOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!form.name.trim()) return;
                const created = await apiFetch('/v1/workflows', {
                  method: 'POST',
                  body: JSON.stringify({ name: form.name, description: form.description || 'Automated multi-model workflow' }),
                });
                setCreateOpen(false);
                setForm({ name: '', description: '' });
                load();
                setSelectedId(created.id);
                onNotify('Workflow created', created.name, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Create Workflow
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
