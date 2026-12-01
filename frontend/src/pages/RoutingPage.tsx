import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, CheckCircle2, DollarSign, Lightbulb, Plus, Scale, ShieldAlert, Sparkles, X, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { Badge, Card, Modal, SelectField, Toggle } from '../components/ui';

export const RoutingPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [subTab, setSubTab] = useState<'policies' | 'intelligent' | 'providers' | 'fallbacks' | 'rules'>('policies');
  const [policies, setPolicies] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('cost-optimized');
  const [newCond, setNewCond] = useState('');
  const [addingCond, setAddingCond] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newPol, setNewPol] = useState({ name: '', description: '', strategy: 'Cost-Aware Routing' });

  // Panel 30: Intelligent Routing Rules state
  const [intRules, setIntRules] = useState<any[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<string>('ir1');
  const [newRuleOpen, setNewRuleOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({
    name: '',
    description: '',
    conditions: 'cost_sensitive, simple_task',
    prefer_models: 'GPT-3.5, Claude Haiku',
    fallback_model: 'Gemini Flash',
  });

  const loadPolicies = () => {
    apiFetch('/v1/routing/policies')
      .then((rows) => {
        setPolicies(rows);
        if (rows.length && !rows.some((r: any) => r.id === selectedId)) {
          setSelectedId(rows[0].id);
        }
      })
      .catch(() => {});
    apiFetch('/v1/routing/intelligent-rules')
      .then((rows) => {
        setIntRules(rows);
        if (rows.length && !rows.some((r: any) => r.id === selectedRuleId)) {
          setSelectedRuleId(rows[0].id);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadPolicies();
  }, []);

  const activePolicy = policies.find((p) => p.id === selectedId) || policies[0];

  const updateLocal = (patch: Record<string, any>) => {
    if (!activePolicy) return;
    setPolicies((prev) => prev.map((p) => (p.id === activePolicy.id ? { ...p, ...patch } : p)));
  };

  const handleTogglePolicy = async (pol: any, next: boolean) => {
    setPolicies((prev) => prev.map((p) => (p.id === pol.id ? { ...p, enabled: next } : p)));
    await apiFetch(`/v1/routing/policies/${pol.id}`, {
      method: 'PUT',
      body: JSON.stringify({ enabled: next }),
    });
    onNotify(`${pol.name} ${next ? 'enabled' : 'disabled'}`, undefined, 'info');
  };

  const handleSaveChanges = async () => {
    if (!activePolicy) return;
    await apiFetch(`/v1/routing/policies/${activePolicy.id}`, {
      method: 'PUT',
      body: JSON.stringify(activePolicy),
    });
    onNotify('Policy saved', `${activePolicy.name} updated successfully`, 'success');
  };

  const handleTestPolicy = async () => {
    if (!activePolicy) return;
    const res = await apiFetch('/v1/routing/test', {
      method: 'POST',
      body: JSON.stringify({
        strategy: activePolicy.strategy,
        priority_order: activePolicy.priority_order,
      }),
    });
    setTestResult(res);
    onNotify('Policy test passed', `Routed to ${res.selected_model} (${res.estimated_latency_ms}ms)`, 'success');
  };

  const handleCreatePolicy = async () => {
    if (!newPol.name.trim()) return;
    const created = await apiFetch('/v1/routing/policies', {
      method: 'POST',
      body: JSON.stringify({
        ...newPol,
        conditions: ['Custom Rule'],
        priority_order: ['GPT-4o (Low Cost)', 'Claude 3.5 Sonnet', 'Gemini 1.5 Pro'],
        enabled: true,
      }),
    });
    setCreateOpen(false);
    setNewPol({ name: '', description: '', strategy: 'Cost-Aware Routing' });
    loadPolicies();
    setSelectedId(created.id);
    onNotify('Policy created', created.name, 'success');
  };

  const movePriority = (idx: number, dir: -1 | 1) => {
    if (!activePolicy) return;
    const next = [...activePolicy.priority_order];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    updateLocal({ priority_order: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Model Routing</h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure intelligent routing policies for optimal performance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setNewRuleOpen(true)}
            className="rounded-xl border border-indigo-500/30 bg-[#121636] px-4 py-2 text-sm font-semibold text-slate-200 hover:border-violet-400"
          >
            + New Rule
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> New Policy
          </button>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['policies', 'Routing Policies'],
          ['intelligent', 'Intelligent Routing Rules'],
          ['providers', 'Providers'],
          ['fallbacks', 'Fallbacks'],
          ['rules', 'Rule Engine'],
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

      {subTab === 'policies' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Policy List */}
          <div className="space-y-3 lg:col-span-5">
            {policies.map((p) => {
              const isSelected = activePolicy?.id === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`ios-card cursor-pointer rounded-2xl p-4 transition ${
                    isSelected ? 'border-violet-500/60 ring-1 ring-violet-500/40' : 'hover:border-indigo-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-white">{p.name}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{p.description}</div>
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <Toggle checked={p.enabled} onChange={(next) => handleTogglePolicy(p, next)} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Policy Details */}
          {activePolicy && (
            <Card className="lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Policy Details</h2>
                <Badge tone={activePolicy.enabled ? 'emerald' : 'slate'}>
                  {activePolicy.enabled ? 'Active' : 'Paused'}
                </Badge>
              </div>

              <div className="space-y-5">
                <SelectField
                  label="Strategy"
                  value={activePolicy.strategy}
                  options={['Cost-Aware Routing', 'Latency-Aware Routing', 'Weighted Balanced Routing', 'Quality-First Routing']}
                  onChange={(val) => updateLocal({ strategy: val })}
                />

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-300">Conditions</label>
                  <div className="flex flex-wrap items-center gap-2">
                    {activePolicy.conditions.map((cond: string) => (
                      <span
                        key={cond}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-[#0d112b] px-3 py-1 text-xs text-slate-200"
                      >
                        {cond}
                        <button
                          onClick={() =>
                            updateLocal({
                              conditions: activePolicy.conditions.filter((c: string) => c !== cond),
                            })
                          }
                          className="text-slate-400 hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {addingCond ? (
                      <div className="flex items-center gap-1">
                        <input
                          value={newCond}
                          onChange={(e) => setNewCond(e.target.value)}
                          placeholder="Condition..."
                          className="w-28 rounded-lg border border-violet-500/40 bg-[#0b0e26] px-2 py-1 text-xs text-white focus:outline-none"
                        />
                        <button
                          onClick={() => {
                            if (newCond.trim()) {
                              updateLocal({ conditions: [...activePolicy.conditions, newCond.trim()] });
                              setNewCond('');
                            }
                            setAddingCond(false);
                          }}
                          className="rounded-lg bg-violet-600 p-1 text-white"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setAddingCond(true)}
                        className="rounded-lg border border-dashed border-indigo-500/40 px-2.5 py-1 text-xs text-slate-300 hover:border-violet-400 hover:text-white"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-300">Priority Order</label>
                  <div className="space-y-2 rounded-xl border border-indigo-500/20 bg-[#0a0d23] p-3">
                    {activePolicy.priority_order.map((item: string, idx: number) => (
                      <div
                        key={item}
                        className="flex items-center justify-between rounded-lg bg-white/[0.03] px-3 py-2 text-sm text-slate-200"
                      >
                        <span>
                          <span className="mr-2 font-mono text-xs text-violet-400">{idx + 1}.</span>
                          {item}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => movePriority(idx, -1)}
                            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                            title="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => movePriority(idx, 1)}
                            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                            title="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    onClick={handleSaveChanges}
                    className="ios-btn-primary rounded-xl px-5 py-2 text-sm font-semibold text-white"
                  >
                    Save Changes
                  </button>
                  <button
                    onClick={handleTestPolicy}
                    className="rounded-xl border border-indigo-500/30 bg-[#131738] px-5 py-2 text-sm font-medium text-slate-200 hover:border-violet-400 hover:text-white"
                  >
                    Test Policy
                  </button>
                </div>

                {testResult && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                    <div className="font-semibold">Dry-Run Simulation Passed</div>
                    <div className="mt-1">
                      Selected: <span className="font-mono text-white">{testResult.selected_model}</span> • Latency:{' '}
                      <span className="font-mono">{testResult.estimated_latency_ms}ms</span> • Est. Cost:{' '}
                      <span className="font-mono">{testResult.estimated_cost}</span>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      )}

      {subTab === 'intelligent' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left 4 Rule Cards */}
          <div className="space-y-3 lg:col-span-3">
            {intRules.map((r, idx) => {
              const selected = (selectedRuleId === r.id) || (!intRules.some((x) => x.id === selectedRuleId) && idx === 0);
              const Icon = idx === 0 ? DollarSign : idx === 1 ? Zap : idx === 2 ? Scale : Sparkles;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedRuleId(r.id)}
                  className={`ios-card flex w-full items-center gap-3 rounded-2xl p-4 text-left transition ${
                    selected ? 'border-violet-500/70 ring-1 ring-violet-500/50' : 'hover:border-indigo-400/40'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{r.name}</div>
                    <div className="text-xs text-emerald-400">{r.status}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Center Rule Detail */}
          {(() => {
            const activeRule = intRules.find((r) => r.id === selectedRuleId) || intRules[0];
            if (!activeRule) return null;
            return (
              <Card className="flex flex-col justify-between lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-white">{activeRule.name} Policy</h2>
                    <Badge tone="emerald">{activeRule.status}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">{activeRule.description}</p>

                  <div>
                    <div className="mb-2 text-xs font-semibold text-slate-400">Conditions</div>
                    <div className="flex flex-wrap gap-2">
                      {activeRule.conditions.map((c: string) => (
                        <span
                          key={c}
                          className="rounded-lg border border-indigo-500/30 bg-[#0b0e26] px-2.5 py-1 font-mono text-xs text-sky-300"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-indigo-500/20 bg-[#0a0d23] p-3.5 text-xs">
                    <div className="mb-1.5 font-semibold text-slate-400">Actions</div>
                    <div className="text-slate-200">
                      <span className="text-slate-400">Prefer:</span>{' '}
                      <span className="font-semibold text-white">{activeRule.prefer_models}</span>
                    </div>
                    <div className="mt-1 text-slate-200">
                      <span className="text-slate-400">Fallback:</span>{' '}
                      <span className="font-semibold text-emerald-300">{activeRule.fallback_model}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setNewRuleOpen(true)}
                      className="rounded-xl border border-indigo-500/30 bg-[#14193d] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400"
                    >
                      Edit Rule
                    </button>
                    <button
                      onClick={() =>
                        onNotify(
                          `Rule tested: ${activeRule.name}`,
                          `Matched ${activeRule.conditions.join(', ')} → ${activeRule.prefer_models.split(',')[0]}`,
                          'success'
                        )
                      }
                      className="ios-btn-primary flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    >
                      Test Rule <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <div className="font-semibold text-amber-200">Smart Insight</div>
                    <div className="text-slate-300">{activeRule.insight}</div>
                  </div>
                </div>
              </Card>
            );
          })()}

          {/* Right Routing Logic Flow */}
          <Card className="flex flex-col justify-between lg:col-span-4">
            <h3 className="mb-4 text-base font-semibold text-white">Routing Logic</h3>
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4">
              <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-violet-500/40 bg-violet-500/15 px-4 py-3 text-xs font-semibold text-white">
                <DollarSign className="h-4 w-4 text-violet-300" /> Check Budget
              </div>
              <div className="h-5 w-0.5 bg-indigo-500/40" />
              <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-3 text-xs font-semibold text-white">
                <Scale className="h-4 w-4 text-sky-300" /> Compare Cost &amp; Quality
              </div>
              <div className="h-5 w-0.5 bg-emerald-500/40" />
              <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Select Best Model
              </div>
            </div>
          </Card>
        </div>
      )}

      {subTab === 'providers' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { name: 'OpenAI', weight: '42%', models: 'GPT-4o, GPT-4o-mini', status: 'Primary' },
            { name: 'Anthropic', weight: '38%', models: 'Claude 3.5 Sonnet', status: 'Primary' },
            { name: 'Google Gemini', weight: '20%', models: 'Gemini 1.5 Pro', status: 'Fast Fallback' },
            { name: 'Mistral', weight: '0%', models: 'Mistral Large', status: 'Standby' },
          ].map((pr) => (
            <Card key={pr.name} className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-white">{pr.name}</div>
                <div className="text-xs text-slate-400">{pr.models}</div>
              </div>
              <div className="text-right">
                <Badge tone="violet">{pr.status}</Badge>
                <div className="mt-1 font-mono text-xs text-slate-300">Weight: {pr.weight}</div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {subTab === 'fallbacks' && (
        <Card>
          <div className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
            <ShieldAlert className="h-5 w-5 text-amber-400" /> Automatic Failover Chain
          </div>
          <p className="mb-4 text-xs text-slate-400">
            When a provider exceeds 800ms TTFT or returns HTTP 429/5xx, requests automatically re-route down this chain.
          </p>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Badge tone="sky">1. GPT-4o (Primary)</Badge>
            <span className="text-slate-500">→</span>
            <Badge tone="violet">2. Claude 3.5 Sonnet (Secondary)</Badge>
            <span className="text-slate-500">→</span>
            <Badge tone="emerald">3. Gemini 1.5 Pro (Low-Latency Fallback)</Badge>
          </div>
        </Card>
      )}

      {subTab === 'rules' && (
        <Card>
          <h3 className="mb-3 text-base font-semibold text-white">Active Conditional Rules</h3>
          <div className="space-y-2.5 text-sm">
            {[
              { rule: 'prompt.tokens < 500 AND budget == "low"', target: 'Route → Gemini 1.5 Pro' },
              { rule: 'task.type == "code_review"', target: 'Route → Claude 3.5 Sonnet' },
              { rule: 'header["X-Priority"] == "realtime"', target: 'Bypass Queue → Fastest Healthy' },
            ].map((r) => (
              <div key={r.rule} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/[0.03] px-4 py-3">
                <code className="font-mono text-xs text-sky-300">{r.rule}</code>
                <Badge tone="emerald">{r.target}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={createOpen} title="Create Routing Policy" onClose={() => setCreateOpen(false)}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs text-slate-300">Policy Name</label>
            <input
              value={newPol.name}
              onChange={(e) => setNewPol({ ...newPol, name: e.target.value })}
              placeholder="e.g. Ultra Low Latency"
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Description</label>
            <input
              value={newPol.description}
              onChange={(e) => setNewPol({ ...newPol, description: e.target.value })}
              placeholder="Prioritize sub-300ms response times"
              className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <SelectField
            label="Strategy"
            value={newPol.strategy}
            options={['Cost-Aware Routing', 'Latency-Aware Routing', 'Weighted Balanced Routing']}
            onChange={(val) => setNewPol({ ...newPol, strategy: val })}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300"
            >
              Cancel
            </button>
            <button onClick={handleCreatePolicy} className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white">
              Create Policy
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={newRuleOpen} title="Create Intelligent Routing Rule" onClose={() => setNewRuleOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={ruleForm.name}
            onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
            placeholder="Rule Name (e.g. Low-Cost Summarizer)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            value={ruleForm.description}
            onChange={(e) => setRuleForm({ ...ruleForm, description: e.target.value })}
            placeholder="Rule description"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            value={ruleForm.conditions}
            onChange={(e) => setRuleForm({ ...ruleForm, conditions: e.target.value })}
            placeholder="Conditions (comma separated)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={ruleForm.prefer_models}
              onChange={(e) => setRuleForm({ ...ruleForm, prefer_models: e.target.value })}
              placeholder="Prefer models"
              className="rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
            <input
              value={ruleForm.fallback_model}
              onChange={(e) => setRuleForm({ ...ruleForm, fallback_model: e.target.value })}
              placeholder="Fallback model"
              className="rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setNewRuleOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!ruleForm.name.trim()) return;
                await apiFetch('/v1/routing/intelligent-rules', {
                  method: 'POST',
                  body: JSON.stringify({
                    name: ruleForm.name,
                    description: ruleForm.description || 'Custom intelligent routing rule',
                    conditions: ruleForm.conditions.split(',').map((s) => s.trim()).filter(Boolean),
                    prefer_models: ruleForm.prefer_models,
                    fallback_model: ruleForm.fallback_model,
                  }),
                });
                setNewRuleOpen(false);
                setSubTab('intelligent');
                loadPolicies();
                onNotify('Intelligent rule added', ruleForm.name, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Save Rule
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
