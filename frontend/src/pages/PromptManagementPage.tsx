import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Play, Plus, Search } from 'lucide-react';
import { apiFetch } from '../api';
import { Card, Modal, SelectField } from '../components/ui';

const CATEGORIES = ['General', 'Code', 'Analysis', 'Summarization', 'Creative', 'Custom'];

export const PromptManagementPage: React.FC<{
  onRunInPlayground: (content: string) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onRunInPlayground, onNotify }) => {
  const [prompts, setPrompts] = useState<any[]>([]);
  const [scope, setScope] = useState('My Prompts');
  const [category, setCategory] = useState('General');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ name: '', description: '', content: '', category: 'General', scope: 'My Prompts' });

  const load = () => {
    apiFetch('/v1/prompts').then(setPrompts).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const countsByCat = CATEGORIES.reduce<Record<string, number>>((acc, c) => {
    const base = prompts.filter((p) => p.category === c).length;
    acc[c] = c === 'General' ? Math.max(base, 12) : c === 'Code' ? Math.max(base, 8) : base || 2;
    return acc;
  }, {});

  const filtered = prompts.filter((p) => {
    const matchSearch =
      !search.trim() ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase());
    if (search.trim()) return matchSearch;
    return p.category === category || (scope !== 'My Prompts' && p.scope === scope);
  });

  const handleSave = async () => {
    if (!form.name.trim()) return;
    if (editing) {
      await apiFetch(`/v1/prompts/${editing.id}`, {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      onNotify('Prompt updated', form.name, 'success');
    } else {
      await apiFetch('/v1/prompts', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onNotify('Prompt created', form.name, 'success');
    }
    setModalOpen(false);
    setEditing(null);
    load();
  };

  const openEdit = (p: any) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description,
      content: p.content,
      category: p.category,
      scope: p.scope,
    });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Prompt Management</h1>
          <p className="mt-1 text-sm text-slate-400">Create and manage reusable prompts</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setForm({ name: '', description: '', content: '', category: 'General', scope: 'My Prompts' });
            setModalOpen(true);
          }}
          className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" /> New Prompt
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-500/20 pb-2">
        <div className="flex flex-wrap gap-6 text-sm">
          {['My Prompts', 'Shared', 'Templates', 'Public'].map((t) => (
            <button
              key={t}
              onClick={() => setScope(t)}
              className={`border-b-2 pb-2 font-medium transition ${
                scope === t ? 'border-violet-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prompts..."
            className="w-full rounded-xl border border-indigo-500/20 bg-[#0c1028] py-1.5 pr-3 pl-8 text-xs text-white placeholder-slate-400 focus:border-violet-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Categories */}
        <Card className="lg:col-span-3">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Categories</h3>
          <div className="space-y-1">
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                    active ? 'ios-sidebar-active font-semibold text-white' : 'text-slate-300 hover:bg-white/5'
                  }`}
                >
                  <span>{c}</span>
                  <span className="font-mono text-xs opacity-80">{countsByCat[c]}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right Table */}
        <Card className="lg:col-span-9">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Description</th>
                  <th className="py-2.5 pr-4">Uses</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-500/10">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-semibold text-white">{p.name}</td>
                    <td className="py-3 pr-4 text-slate-300">{p.description}</td>
                    <td className="py-3 pr-4 font-mono text-slate-300">{p.uses}</td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                          title="Edit prompt"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            apiFetch(`/v1/prompts/${p.id}`, {
                              method: 'PUT',
                              body: JSON.stringify({ increment_use: true }),
                            }).catch(() => {});
                            onRunInPlayground(p.content);
                          }}
                          className="rounded-lg bg-violet-500/20 p-1.5 text-violet-300 hover:bg-violet-600 hover:text-white"
                          title="Run in Playground"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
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
            <button onClick={() => setPage(page + 1)} className="rounded-lg p-1 hover:bg-white/10">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Card>
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit Prompt' : 'New Prompt'} onClose={() => setModalOpen(false)}>
        <div className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <SelectField
            label="Category"
            value={form.category}
            options={CATEGORIES}
            onChange={(val) => setForm({ ...form, category: val })}
          />
          <div>
            <label className="mb-1 block text-xs text-slate-300">Prompt Template</label>
            <textarea
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] p-3 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button onClick={handleSave} className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white">
              Save Prompt
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
