import React, { useEffect, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { apiFetch } from '../api';
import { ProviderLogo } from '../components/Illustrations';
import { Badge, Card, Modal, SelectField, Toggle } from '../components/ui';

export const ModelRegistryPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [models, setModels] = useState<any[]>([]);
  const [filter, setFilter] = useState('All Models');
  const [detailModel, setDetailModel] = useState<any>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [form, setForm] = useState({ name: '', provider: 'Custom', context_window: '128K context', cost_per_1k: '0.002' });

  const load = () => {
    apiFetch('/v1/models').then(setModels).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = models.filter((m) => filter === 'All Models' || m.provider === filter);

  const handleToggle = async (m: any, next: boolean) => {
    setModels((prev) => prev.map((x) => (x.id === m.id ? { ...x, enabled: next } : x)));
    await apiFetch(`/v1/models/${m.id}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: next }),
    });
    onNotify(`${m.name} ${next ? 'activated' : 'deactivated'}`, undefined, 'info');
  };

  const handleRegister = async () => {
    if (!form.name.trim()) return;
    await apiFetch('/v1/models', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        provider: form.provider,
        badges: ['Custom', 'Fast'],
        context_window: form.context_window,
        cost_per_1k: Number(form.cost_per_1k) || 0.002,
      }),
    });
    setRegisterOpen(false);
    setForm({ name: '', provider: 'Custom', context_window: '128K context', cost_per_1k: '0.002' });
    load();
    onNotify('Model registered', form.name, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Model Registry</h1>
          <p className="mt-1 text-sm text-slate-400">Manage and explore available models</p>
        </div>
        <button
          onClick={() => setRegisterOpen(true)}
          className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> Register Model
        </button>
      </div>

      <div className="flex flex-wrap gap-5 border-b border-indigo-500/20 text-sm">
        {['All Models', 'OpenAI', 'Anthropic', 'Google', 'Mistral', 'Custom'].map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            className={`border-b-2 pb-2.5 font-medium transition ${
              filter === t ? 'border-violet-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((m) => (
          <Card key={m.id} className="flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <ProviderLogo provider={m.provider} className="h-11 w-11 shrink-0" />
                <div>
                  <h3 className="text-base font-bold text-white">{m.name}</h3>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(m.badges || []).map((b: string, idx: number) => (
                      <Badge key={b} tone={idx === 0 ? 'emerald' : 'sky'}>
                        {b}
                      </Badge>
                    ))}
                  </div>
                  <p className="mt-2.5 font-mono text-xs text-slate-400">
                    {m.context_window} • ${m.cost_per_1k}/1K tokens
                  </p>
                </div>
              </div>
              <Toggle checked={m.enabled} onChange={(next) => handleToggle(m, next)} />
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-indigo-500/15 pt-3">
              <button
                onClick={() => setDetailModel(m)}
                className="flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                View Details <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-xs text-slate-400">Avg {m.avg_latency_ms}ms</span>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={!!detailModel}
        title={detailModel?.name || ''}
        subtitle={detailModel?.provider}
        onClose={() => setDetailModel(null)}
      >
        {detailModel && (
          <div className="space-y-3 text-sm text-slate-300">
            <p>{detailModel.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#0a0d23] p-3 font-mono text-xs">
              <div>Context: {detailModel.context_window}</div>
              <div>Pricing: ${detailModel.cost_per_1k}/1K</div>
              <div>Avg Latency: {detailModel.avg_latency_ms}ms</div>
              <div>Status: {detailModel.enabled ? 'Enabled' : 'Disabled'}</div>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={registerOpen} title="Register New Model" onClose={() => setRegisterOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Model Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Llama 3.3 70B"
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <SelectField
            label="Provider"
            value={form.provider}
            options={['Custom', 'OpenAI', 'Anthropic', 'Google', 'Mistral']}
            onChange={(val) => setForm({ ...form, provider: val })}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-300">Context Window</label>
              <input
                value={form.context_window}
                onChange={(e) => setForm({ ...form, context_window: e.target.value })}
                className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-300">Cost per 1K ($)</label>
              <input
                value={form.cost_per_1k}
                onChange={(e) => setForm({ ...form, cost_per_1k: e.target.value })}
                className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setRegisterOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button onClick={handleRegister} className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white">
              Register Model
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
