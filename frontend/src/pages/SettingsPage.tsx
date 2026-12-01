import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  Gauge,
  Info,
  Key,
  MoreVertical,
  PauseCircle,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart, DonutChart, MiniSparkline, RadialGauge } from '../components/Charts';
import { ProviderLogo } from '../components/Illustrations';
import { Badge, Card, Modal, SelectField, Toggle } from '../components/ui';
import { DocsTab, PageId, SettingsTab } from '../types';

export const SettingsPage: React.FC<{
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onNavigate: (page: PageId, opts?: { docsTab?: DocsTab }) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ activeTab, onTabChange, onNavigate, onNotify }) => {
  const [settings, setSettings] = useState<any>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [keysData, setKeysData] = useState<any>(null);
  const [teamData, setTeamData] = useState<any>(null);
  const [billing, setBilling] = useState<any>(null);
  const [cache, setCache] = useState<any>(null);
  const [rateLimits, setRateLimits] = useState<any>(null);

  // Modals & forms
  const [configProvider, setConfigProvider] = useState<any>(null);
  const [providerKeyInput, setProviderKeyInput] = useState('');
  const [addProviderOpen, setAddProviderOpen] = useState(false);
  const [newProv, setNewProv] = useState({ name: '', models_summary: '', api_key: '' });
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [newKeyOpen, setNewKeyOpen] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeyDesc, setNewKeyDesc] = useState('');

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Developer');
  const [memberMenuId, setMemberMenuId] = useState<string | null>(null);

  const [billingPeriod, setBillingPeriod] = useState('Last 30 Days');

  const [ruleOpen, setRuleOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any>(null);
  const [ruleForm, setRuleForm] = useState({
    endpoint: '/api/v1/chat',
    limit_str: '150/min',
    window: '1 min',
    action: 'Throttle',
  });

  const loadAll = () => {
    apiFetch('/v1/settings').then(setSettings).catch(() => {});
    apiFetch('/v1/providers').then(setProviders).catch(() => {});
    apiFetch('/v1/keys').then(setKeysData).catch(() => {});
    apiFetch('/v1/team').then(setTeamData).catch(() => {});
    apiFetch(`/v1/billing?period=${encodeURIComponent(billingPeriod)}`).then(setBilling).catch(() => {});
    apiFetch('/v1/cache').then(setCache).catch(() => {});
    apiFetch('/v1/rate-limits').then(setRateLimits).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, [billingPeriod]);

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'providers', label: 'Providers' },
    { id: 'api-keys', label: 'API Keys' },
    { id: 'team', label: 'Team & Access' },
    { id: 'billing', label: 'Billing & Usage' },
    { id: 'cache', label: 'Cache' },
    { id: 'rate-limits', label: 'Rate Limits' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'integrations', label: 'Integrations' },
    { id: 'advanced', label: 'Advanced' },
  ];

  const saveGeneral = async () => {
    if (!settings) return;
    await apiFetch('/v1/settings', { method: 'PUT', body: JSON.stringify(settings) });
    onNotify('Settings saved', 'Configuration updated successfully', 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">Configure your InferenceOS platform</p>
      </div>

      {/* Horizontal Settings Navigation */}
      <div className="flex gap-5 overflow-x-auto border-b border-indigo-500/20 text-sm">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onTabChange(t.id)}
            className={`shrink-0 border-b-2 pb-2.5 font-medium transition ${
              activeTab === t.id
                ? 'border-violet-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── PANEL 7: General ── */}
      {activeTab === 'general' && settings && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <h2 className="mb-4 text-base font-semibold text-white">General Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Instance Name</label>
                <input
                  value={settings.instance_name}
                  onChange={(e) => setSettings({ ...settings, instance_name: e.target.value })}
                  className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
                />
              </div>
              <SelectField
                label="Environment"
                value={settings.environment}
                options={['Production', 'Staging', 'Development']}
                onChange={(val) => setSettings({ ...settings, environment: val })}
              />
              <SelectField
                label="Default Routing Policy"
                value={settings.default_routing_policy}
                options={['Balanced', 'Cost Optimized', 'Performance First']}
                onChange={(val) => setSettings({ ...settings, default_routing_policy: val })}
              />
              <button onClick={saveGeneral} className="ios-btn-primary rounded-xl px-5 py-2 text-sm font-semibold text-white">
                Save Settings
              </button>
            </div>
          </Card>

          <Card className="lg:col-span-6">
            <h2 className="mb-4 text-base font-semibold text-white">Documentation &amp; Resources</h2>
            <div className="space-y-3">
              {[
                {
                  title: 'User Guide',
                  desc: 'Learn how to use InferenceOS',
                  tab: 'documentation' as DocsTab,
                },
                {
                  title: 'API Reference',
                  desc: 'Explore our API docs',
                  tab: 'api-reference' as DocsTab,
                },
                {
                  title: 'Architecture Guide',
                  desc: 'Understand the system design',
                  tab: 'architecture' as DocsTab,
                },
              ].map((doc) => (
                <button
                  key={doc.title}
                  onClick={() => onNavigate('docs', { docsTab: doc.tab })}
                  className="flex w-full items-center justify-between rounded-xl border border-indigo-500/20 bg-[#0b0e26] p-4 text-left transition hover:border-violet-400"
                >
                  <div>
                    <div className="font-semibold text-white">{doc.title}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{doc.desc}</div>
                  </div>
                  <ExternalLink className="h-4 w-4 text-sky-400" />
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── PANEL 10: Providers & General Configuration ── */}
      {activeTab === 'providers' && settings && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-white">AI Providers</h2>
                <p className="text-xs text-slate-400">Manage your AI model providers and API keys</p>
              </div>
              <div className="space-y-3">
                {providers.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#0b0e26] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <ProviderLogo provider={p.name} className="h-9 w-9" />
                      <div>
                        <div className="font-semibold text-white">{p.name}</div>
                        <div className="text-xs text-slate-400">{p.models_summary}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Toggle
                        checked={p.enabled}
                        onChange={async (next) => {
                          await apiFetch(`/v1/providers/${p.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({ enabled: next }),
                          });
                          loadAll();
                          onNotify(`${p.name} ${next ? 'enabled' : 'disabled'}`, undefined, 'info');
                        }}
                      />
                      <button
                        onClick={() => {
                          setConfigProvider(p);
                          setProviderKeyInput('');
                        }}
                        className="rounded-lg border border-indigo-500/30 bg-[#14193d] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400"
                      >
                        Configure
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setAddProviderOpen(true)}
                className="ios-btn-primary mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" /> Add Provider
              </button>
            </Card>

            <Card className="lg:col-span-5">
              <h2 className="mb-4 text-base font-semibold text-white">General Configuration</h2>
              <div className="space-y-4">
                <SelectField
                  label="Default Routing Strategy"
                  value={settings.default_routing_strategy}
                  options={['Cost Optimized', 'Performance First', 'Balanced']}
                  onChange={(val) => setSettings({ ...settings, default_routing_strategy: val })}
                />
                <SelectField
                  label="Request Timeout (seconds)"
                  value={String(settings.request_timeout)}
                  options={['15', '30', '60', '120']}
                  onChange={(val) => setSettings({ ...settings, request_timeout: Number(val) })}
                />
                <SelectField
                  label="Max Retries"
                  value={String(settings.max_retries)}
                  options={['1', '2', '3', '5']}
                  onChange={(val) => setSettings({ ...settings, max_retries: Number(val) })}
                />
                <SelectField
                  label="Rate Limit (req/min)"
                  value={String(settings.rate_limit_rpm)}
                  options={['500', '1000', '2500', '5000']}
                  onChange={(val) => setSettings({ ...settings, rate_limit_rpm: Number(val) })}
                />
                <button
                  onClick={saveGeneral}
                  className="ios-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold text-white"
                >
                  Save Changes
                </button>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold text-white">Environment</div>
                <div className="mt-1 flex items-center gap-2 text-xs text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> {settings.environment}
                </div>
              </div>
              <button
                onClick={async () => {
                  const next = settings.environment === 'Production' ? 'Staging' : 'Production';
                  await apiFetch('/v1/settings', { method: 'PUT', body: JSON.stringify({ environment: next }) });
                  loadAll();
                  onNotify('Environment switched', `Active environment: ${next}`, 'info');
                }}
                className="rounded-xl border border-indigo-500/30 bg-[#14193d] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-violet-400"
              >
                Switch Environment
              </button>
            </Card>

            <Card className="flex items-center justify-between border-rose-500/30 bg-rose-950/15">
              <div>
                <div className="text-sm font-semibold text-rose-300">Danger Zone</div>
                <div className="mt-0.5 text-xs text-slate-400">Restore default policies, keys, and sample data</div>
              </div>
              <button
                onClick={() => setResetConfirmOpen(true)}
                className="rounded-xl border border-rose-500/50 bg-rose-600/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-600 hover:text-white"
              >
                Reset All Settings
              </button>
            </Card>
          </div>
        </div>
      )}

      {/* ── PANEL 16: API Key Management ── */}
      {activeTab === 'api-keys' && keysData && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <Key className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">API Key Management</h2>
                <p className="text-xs text-slate-400">Manage your API keys securely</p>
              </div>
            </div>
            <button
              onClick={() => setNewKeyOpen(true)}
              className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Generate New Key
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="text-center">
              <Key className="mx-auto mb-2 h-5 w-5 text-sky-400" />
              <div className="text-2xl font-bold text-white">{keysData.summary.total}</div>
              <div className="text-xs text-slate-400">Total Keys</div>
            </Card>
            <Card className="text-center">
              <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-400" />
              <div className="text-2xl font-bold text-white">{keysData.summary.active}</div>
              <div className="text-xs text-slate-400">Active</div>
            </Card>
            <Card className="text-center">
              <PauseCircle className="mx-auto mb-2 h-5 w-5 text-amber-400" />
              <div className="text-2xl font-bold text-white">{keysData.summary.expired}</div>
              <div className="text-xs text-slate-400">Expired</div>
            </Card>
            <Card className="text-center">
              <ShieldCheck className="mx-auto mb-2 h-5 w-5 text-violet-400" />
              <div className="text-2xl font-bold text-white">{keysData.summary.secure_pct}</div>
              <div className="text-xs text-slate-400">Secure</div>
            </Card>
          </div>

          <Card className="space-y-3">
            {keysData.keys.map((k: any) => {
              const revealed = !!revealedKeys[k.id];
              return (
                <div
                  key={k.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#0b0e26] px-4 py-3.5"
                >
                  <div>
                    <div className="font-semibold text-white">{k.name}</div>
                    <div className="text-xs text-slate-400">{k.description}</div>
                    <div className="mt-1 font-mono text-xs text-slate-300">
                      {revealed ? k.full_key : k.masked_key}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={k.status === 'Active' ? 'emerald' : 'rose'}>{k.status}</Badge>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(k.full_key);
                        onNotify('API Key copied', k.name, 'success');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                      title="Copy key"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setRevealedKeys((prev) => ({ ...prev, [k.id]: !revealed }))}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                      title={revealed ? 'Hide key' : 'Reveal key'}
                    >
                      {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={async () => {
                        await apiFetch(`/v1/keys/${k.id}`, { method: 'DELETE' });
                        loadAll();
                        onNotify('API Key deleted', k.name, 'info');
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                      title="Delete key"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </Card>

          <Card>
            <h3 className="mb-3 text-sm font-semibold text-white">Security Best Practices</h3>
            <div className="space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Keep your keys confidential
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Rotate keys regularly
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Use environment variables
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ── PANEL 17: Team & Access Management ── */}
      {activeTab === 'team' && teamData && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Team &amp; Access Management</h2>
                <p className="text-xs text-slate-400">Manage your team and permissions</p>
              </div>
            </div>
            <button
              onClick={() => setInviteOpen(true)}
              className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              <UserPlus className="h-4 w-4" /> Invite Member
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {teamData.members.map((m: any) => (
              <Card key={m.id} className="relative text-center">
                <div className="absolute top-3 right-3">
                  <button
                    onClick={() => setMemberMenuId(memberMenuId === m.id ? null : m.id)}
                    className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  {memberMenuId === m.id && (
                    <div className="ios-card absolute right-0 z-20 mt-1 w-36 rounded-xl p-1 text-left text-xs shadow-xl">
                      {['Owner', 'Admin', 'Developer', 'Viewer'].map((r) => (
                        <button
                          key={r}
                          onClick={async () => {
                            await apiFetch(`/v1/team/${m.id}/role`, {
                              method: 'PUT',
                              body: JSON.stringify({ role: r }),
                            });
                            setMemberMenuId(null);
                            loadAll();
                            onNotify('Role updated', `${m.name} is now ${r}`, 'success');
                          }}
                          className="block w-full rounded-lg px-2.5 py-1.5 text-slate-200 hover:bg-violet-500/25"
                        >
                          Set {r}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-bold text-white">
                  {m.initials}
                </div>
                <div className="text-base font-bold text-white">{m.name}</div>
                <div className="mt-1">
                  <Badge tone={m.role === 'Owner' ? 'amber' : m.role === 'Admin' ? 'sky' : 'emerald'}>
                    {m.role}
                  </Badge>
                </div>
                <div className="mt-2.5 text-xs text-slate-300">{m.email}</div>
                <div className="mt-1 text-[11px] text-slate-400">{m.joined}</div>
              </Card>
            ))}
          </div>

          <Card>
            <h3 className="mb-1 text-base font-semibold text-white">Permission Roles</h3>
            <p className="mb-4 text-xs text-slate-400">Manage what each role can do</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { role: 'Owner', desc: 'Full access to all features' },
                { role: 'Admin', desc: 'Manage users, settings' },
                { role: 'Developer', desc: 'Use platform features' },
                { role: 'Viewer', desc: 'View analytics only' },
              ].map((r) => (
                <div key={r.role} className="rounded-xl border border-indigo-500/20 bg-[#0b0e26] p-4 text-center">
                  <div className="font-semibold text-white">{r.role}</div>
                  <div className="mt-1 text-xs text-slate-400">{r.desc}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Pending Invitations</h3>
              <span className="text-xs text-slate-400">{teamData.invitations.length} pending invitation</span>
            </div>
            <div className="space-y-2.5">
              {teamData.invitations.map((inv: any) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#0b0e26] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-600/30 text-xs font-bold text-violet-200">
                      {inv.email[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white">{inv.email}</div>
                      <div className="text-xs text-slate-400">{inv.invited_ago}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await apiFetch(`/v1/team/invitations/${inv.id}/resend`, { method: 'POST' });
                        loadAll();
                        onNotify('Invitation resent', inv.email, 'success');
                      }}
                      className="rounded-lg border border-indigo-500/30 bg-[#14193d] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400"
                    >
                      Resend
                    </button>
                    <button
                      onClick={async () => {
                        await apiFetch(`/v1/team/invitations/${inv.id}`, { method: 'DELETE' });
                        loadAll();
                        onNotify('Invitation cancelled', inv.email, 'info');
                      }}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/25"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── PANEL 18: Billing & Usage ── */}
      {activeTab === 'billing' && billing && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Billing &amp; Usage</h2>
                <p className="text-xs text-slate-400">Track your usage, manage billing and view costs</p>
              </div>
            </div>
            <select
              value={billingPeriod}
              onChange={(e) => setBillingPeriod(e.target.value)}
              className="rounded-xl border border-indigo-500/25 bg-[#0e122d] px-3.5 py-2 text-xs text-slate-200"
            >
              <option>Last 30 Days</option>
              <option>Last 90 Days</option>
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <div className="text-xs text-slate-400">Total Cost</div>
              <div className="mt-1 text-2xl font-bold text-white">{billing.total_cost}</div>
              <div className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                <TrendingDown className="h-3.5 w-3.5" /> {billing.cost_delta}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Tokens Used</div>
              <div className="mt-1 text-2xl font-bold text-white">{billing.tokens_used}</div>
              <div className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" /> {billing.tokens_delta}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Cost Savings</div>
              <div className="mt-1 text-2xl font-bold text-white">{billing.cost_savings}</div>
              <div className="mt-1 flex items-center gap-1 text-xs text-emerald-400">
                <TrendingUp className="h-3.5 w-3.5" /> {billing.savings_delta}
              </div>
            </Card>
          </div>

          <Card>
            <h3 className="mb-3 text-base font-semibold text-white">Cost Trend</h3>
            <AreaLineChart
              data={billing.cost_trend}
              xKey="date"
              series={[{ key: 'cost', label: 'Daily Spend', color: '#8b5cf6' }]}
              yLabels={['$0', '$10', '$20', '$30']}
              valuePrefix="$"
              height={180}
            />
          </Card>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <h3 className="mb-4 text-base font-semibold text-white">Usage Breakdown</h3>
              <DonutChart
                items={(billing.usage_breakdown || []).map((u: any, idx: number) => ({
                  name: u.name,
                  value: u.usage_pct,
                  color: idx === 0 ? '#38bdf8' : idx === 1 ? '#10b981' : '#f59e0b',
                }))}
                centerLabel={billing.total_cost}
                centerSub="Spend"
              />
            </Card>
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Billing History</h3>
                <button
                  onClick={() => onNotify('Invoices up to date', 'All monthly invoices paid', 'info')}
                  className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-3">
                {billing.billing_history.map((b: any) => (
                  <div
                    key={b.date}
                    className="flex items-center justify-between rounded-xl border border-indigo-500/15 bg-[#0b0e26] px-4 py-2.5 text-xs"
                  >
                    <span className="text-slate-200">{b.date}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-white">{b.amount}</span>
                      <Badge tone="emerald">{b.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── PANEL 19: Cache Management ── */}
      {activeTab === 'cache' && cache && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Cache Management</h2>
              <p className="text-xs text-slate-400">Manage Redis cache and optimize performance</p>
            </div>
            <button
              onClick={async () => {
                await apiFetch('/v1/cache/clear', { method: 'POST' });
                loadAll();
                onNotify('Cache cleared', 'All cached inference entries flushed', 'info');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              Clear Cache
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="flex items-center gap-4">
              <RadialGauge percentage={cache.hit_rate} label="Hit" color="#10b981" size={84} />
              <div>
                <div className="text-xs text-slate-400">Cache Hit Rate</div>
                <div className="text-2xl font-bold text-white">{cache.hit_rate}%</div>
                <div className="text-xs text-emerald-400">↑ 5.2%</div>
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Total Hits</div>
              <div className="mt-1 text-2xl font-bold text-white">{(cache.total_hits / 1000).toFixed(0)}K</div>
              <div className="mt-1 text-xs text-emerald-400">↑ 12%</div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Total Misses</div>
              <div className="mt-1 text-2xl font-bold text-white">{(cache.total_misses / 1000).toFixed(0)}K</div>
              <div className="mt-1 text-xs text-rose-400">↓ 3%</div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card>
              <h3 className="mb-4 text-base font-semibold text-white">Cache Settings</h3>
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-200">Enable Caching</span>
                  <Toggle
                    checked={cache.settings.enabled}
                    onChange={(next) =>
                      setCache({ ...cache, settings: { ...cache.settings, enabled: next } })
                    }
                  />
                </div>
                <SelectField
                  label="Default TTL"
                  value={cache.settings.default_ttl}
                  options={['15 min', '30 min', '1 hour', '6 hours', '24 hours']}
                  onChange={(val) =>
                    setCache({ ...cache, settings: { ...cache.settings, default_ttl: val } })
                  }
                />
                <SelectField
                  label="Max Memory"
                  value={cache.settings.max_memory}
                  options={['256 MB', '512 MB', '1 GB', '4 GB']}
                  onChange={(val) =>
                    setCache({ ...cache, settings: { ...cache.settings, max_memory: val } })
                  }
                />
                <SelectField
                  label="Eviction Policy"
                  value={cache.settings.eviction_policy}
                  options={['allkeys-lru', 'volatile-lru', 'allkeys-lfu']}
                  onChange={(val) =>
                    setCache({ ...cache, settings: { ...cache.settings, eviction_policy: val } })
                  }
                />
                <button
                  onClick={async () => {
                    await apiFetch('/v1/cache', { method: 'PUT', body: JSON.stringify(cache.settings) });
                    onNotify('Cache settings saved', undefined, 'success');
                  }}
                  className="ios-btn-primary rounded-xl px-5 py-2 text-xs font-semibold text-white"
                >
                  Save Settings
                </button>
              </div>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <h3 className="mb-4 text-base font-semibold text-white">Cache Statistics</h3>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Memory Usage</span>
                    <span className="font-mono font-semibold text-white">{cache.stats.memory_usage}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Keys Stored</span>
                    <span className="font-mono font-semibold text-white">{cache.stats.keys_stored}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Avg. Get Time</span>
                    <span className="font-mono font-semibold text-emerald-400">{cache.stats.avg_get_ms}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Avg. Set Time</span>
                    <span className="font-mono font-semibold text-sky-400">{cache.stats.avg_set_ms}</span>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <MiniSparkline values={cache.stats.sparkline} color="#38bdf8" height={52} />
              </div>
            </Card>
          </div>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">Recent Cache Activity</h3>
              <span className="text-xs text-sky-400">View All →</span>
            </div>
            <div className="space-y-2 font-mono text-xs">
              {cache.activity.slice(0, 5).map((a: any) => (
                <div
                  key={a.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0b0e26] px-3.5 py-2"
                >
                  <span className="text-emerald-400">
                    ● {a.method} {a.endpoint} - {a.result}
                  </span>
                  <span className="text-slate-400">
                    {a.latency_ms}ms • {a.time_ago}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── PANEL 20: Rate Limit Configuration ── */}
      {activeTab === 'rate-limits' && rateLimits && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <Gauge className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Rate Limit Configuration</h2>
                <p className="text-xs text-slate-400">Control request limits and prevent abuse</p>
              </div>
            </div>
            <button
              onClick={() => {
                setEditingRule(null);
                setRuleForm({ endpoint: '/api/v1/chat', limit_str: '150/min', window: '1 min', action: 'Throttle' });
                setRuleOpen(true);
              }}
              className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" /> Add Rule
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <div className="text-xs text-slate-400">Requests per Minute</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {rateLimits.global_limits.global_rpm}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Requests per Hour</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {rateLimits.global_limits.global_rph.toLocaleString()}
              </div>
            </Card>
            <Card>
              <div className="text-xs text-slate-400">Concurrent Requests</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {rateLimits.global_limits.global_concurrent}
              </div>
            </Card>
          </div>

          <Card>
            <h3 className="mb-4 text-base font-semibold text-white">Custom Rules</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                    <th className="py-2 pr-4">Endpoint</th>
                    <th className="py-2 pr-4">Limit</th>
                    <th className="py-2 pr-4">Window</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-500/10">
                  {rateLimits.rules.map((r: any) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-sky-300">{r.endpoint}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-white">{r.limit_str}</td>
                      <td className="py-3 pr-4 text-xs text-slate-300">{r.window}</td>
                      <td className="py-3 pr-4">
                        <Badge
                          tone={r.action === 'Block' ? 'rose' : r.action === 'Throttle' ? 'amber' : 'emerald'}
                        >
                          {r.action}
                        </Badge>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-3">
                          <Toggle
                            checked={r.enabled}
                            onChange={async (next) => {
                              await apiFetch(`/v1/rate-limits/rules/${r.id}`, {
                                method: 'PUT',
                                body: JSON.stringify({ enabled: next }),
                              });
                              loadAll();
                            }}
                          />
                          <button
                            onClick={() => {
                              setEditingRule(r);
                              setRuleForm({
                                endpoint: r.endpoint,
                                limit_str: r.limit_str,
                                window: r.window,
                                action: r.action,
                              });
                              setRuleOpen(true);
                            }}
                            className="text-slate-400 hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              await apiFetch(`/v1/rate-limits/rules/${r.id}`, { method: 'DELETE' });
                              loadAll();
                              onNotify('Rule deleted', r.endpoint, 'info');
                            }}
                            className="text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="flex items-center gap-3 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-4 text-xs text-sky-100">
            <Info className="h-5 w-5 shrink-0 text-sky-400" />
            <div>
              <div className="font-semibold">About Rate Limiting</div>
              <div className="text-slate-300">
                Rate limiting helps prevent abuse, ensures fair usage and keeps your platform stable.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Notifications / Integrations / Advanced / Routing / Security quick tabs ── */}
      {(activeTab === 'notifications' || activeTab === 'integrations' || activeTab === 'advanced' || activeTab === 'routing' || activeTab === 'security') && settings && (
        <Card>
          <h3 className="mb-4 text-base font-semibold capitalize text-white">{activeTab} Configuration</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#0b0e26] p-4">
              <div>
                <div className="text-sm font-medium text-white">Real-time Alerting &amp; Webhooks</div>
                <div className="text-xs text-slate-400">Notify Slack &amp; email on latency spikes or failover</div>
              </div>
              <Toggle
                checked={!!settings.notifications?.email_alerts}
                onChange={(next) =>
                  setSettings({
                    ...settings,
                    notifications: { ...settings.notifications, email_alerts: next },
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#0b0e26] p-4">
              <div>
                <div className="text-sm font-medium text-white">OpenTelemetry &amp; Prometheus Export</div>
                <div className="text-xs text-slate-400">Stream live trace spans and gateway metrics</div>
              </div>
              <Toggle
                checked={!!settings.integrations?.opentelemetry}
                onChange={(next) =>
                  setSettings({
                    ...settings,
                    integrations: { ...settings.integrations, opentelemetry: next },
                  })
                }
              />
            </div>
            <button onClick={saveGeneral} className="ios-btn-primary rounded-xl px-5 py-2 text-sm font-semibold text-white">
              Save Preferences
            </button>
          </div>
        </Card>
      )}

      {/* ── Modals ── */}
      <Modal
        open={!!configProvider}
        title={`Configure ${configProvider?.name || ''}`}
        subtitle="Connect a live API key (optional — works locally with built-in simulation too)"
        onClose={() => setConfigProvider(null)}
      >
        <div className="space-y-4">
          <input
            type="password"
            value={providerKeyInput}
            onChange={(e) => setProviderKeyInput(e.target.value)}
            placeholder="Paste API key (e.g. sk-...)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setConfigProvider(null)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                await apiFetch(`/v1/providers/${configProvider.id}`, {
                  method: 'PUT',
                  body: JSON.stringify({ api_key: providerKeyInput }),
                });
                setConfigProvider(null);
                loadAll();
                onNotify('Provider updated', configProvider.name, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Save Key
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={addProviderOpen} title="Add AI Provider" onClose={() => setAddProviderOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={newProv.name}
            onChange={(e) => setNewProv({ ...newProv, name: e.target.value })}
            placeholder="Provider name (e.g. Groq)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            value={newProv.models_summary}
            onChange={(e) => setNewProv({ ...newProv, models_summary: e.target.value })}
            placeholder="Models (e.g. Llama 3.3 70B)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            type="password"
            value={newProv.api_key}
            onChange={(e) => setNewProv({ ...newProv, api_key: e.target.value })}
            placeholder="API Key (optional)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setAddProviderOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!newProv.name.trim()) return;
                await apiFetch('/v1/providers', { method: 'POST', body: JSON.stringify(newProv) });
                setAddProviderOpen(false);
                setNewProv({ name: '', models_summary: '', api_key: '' });
                loadAll();
                onNotify('Provider added', newProv.name, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Add Provider
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={resetConfirmOpen} title="Reset All Settings?" onClose={() => setResetConfirmOpen(false)}>
        <p className="mb-4 text-sm text-slate-300">
          This will restore default routing policies, API keys, team members, cache settings, and metrics.
        </p>
        <div className="flex justify-end gap-2">
          <button onClick={() => setResetConfirmOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
            Cancel
          </button>
          <button
            onClick={async () => {
              await apiFetch('/v1/settings/reset', { method: 'POST' });
              setResetConfirmOpen(false);
              loadAll();
              onNotify('Settings reset', 'Platform restored to defaults', 'info');
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Confirm Reset
          </button>
        </div>
      </Modal>

      <Modal open={newKeyOpen} title="Generate New API Key" onClose={() => setNewKeyOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            placeholder="Key Name (e.g. Staging Gateway)"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            value={newKeyDesc}
            onChange={(e) => setNewKeyDesc(e.target.value)}
            placeholder="Description"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setNewKeyOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!newKeyName.trim()) return;
                await apiFetch('/v1/keys', {
                  method: 'POST',
                  body: JSON.stringify({ name: newKeyName, description: newKeyDesc || 'Workspace key' }),
                });
                setNewKeyOpen(false);
                setNewKeyName('');
                setNewKeyDesc('');
                loadAll();
                onNotify('API Key generated', newKeyName, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Generate Key
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={inviteOpen} title="Invite Team Member" onClose={() => setInviteOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="Email address"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <SelectField label="Role" value={inviteRole} options={['Admin', 'Developer', 'Viewer']} onChange={setInviteRole} />
          <div className="flex justify-end gap-2">
            <button onClick={() => setInviteOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!inviteEmail.trim()) return;
                await apiFetch('/v1/team/invite', {
                  method: 'POST',
                  body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
                });
                setInviteOpen(false);
                setInviteEmail('');
                loadAll();
                onNotify('Invitation sent', inviteEmail, 'success');
              }}
              className="ios-btn-primary rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Send Invite
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={ruleOpen} title={editingRule ? 'Edit Rate Limit Rule' : 'Add Rate Limit Rule'} onClose={() => setRuleOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={ruleForm.endpoint}
            onChange={(e) => setRuleForm({ ...ruleForm, endpoint: e.target.value })}
            placeholder="/api/endpoint"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={ruleForm.limit_str}
              onChange={(e) => setRuleForm({ ...ruleForm, limit_str: e.target.value })}
              placeholder="100/min"
              className="rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
            />
            <SelectField
              value={ruleForm.action}
              options={['Throttle', 'Block', 'Allow']}
              onChange={(val) => setRuleForm({ ...ruleForm, action: val })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setRuleOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (editingRule) {
                  await apiFetch(`/v1/rate-limits/rules/${editingRule.id}`, {
                    method: 'PUT',
                    body: JSON.stringify(ruleForm),
                  });
                } else {
                  await apiFetch('/v1/rate-limits/rules', {
                    method: 'POST',
                    body: JSON.stringify(ruleForm),
                  });
                }
                setRuleOpen(false);
                loadAll();
                onNotify('Rate limit rule saved', ruleForm.endpoint, 'success');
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
