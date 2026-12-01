import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Download, Key, Lock, Shield, ShieldAlert, Users } from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart } from '../components/Charts';
import { Badge, Card } from '../components/ui';
import { PageId } from '../types';

export const SecurityPage: React.FC<{
  onNavigate: (page: PageId) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNavigate, onNotify }) => {
  const [subTab, setSubTab] = useState<
    'overview' | 'access' | 'threats' | 'policies' | 'encryption'
  >('overview');
  const [data, setData] = useState<any>(null);

  const load = () => {
    apiFetch('/v1/security').then(setData).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const kpis = data?.kpis || {
    security_score: '98.7%',
    score_delta: '+0.2%',
    blocked_threats: 427,
    threats_delta: '12%',
    failed_logins: 23,
    logins_delta: '-18%',
    active_sessions: '1.2k',
    sessions_delta: '+8%',
  };

  const chart = data?.activity_chart || [];
  const events = data?.recent_events || [];
  const agents = data?.agent_registry || [];
  const packs = data?.policy_packs || [];
  const runtime = data?.runtime_enforcement || {
    invocation: 'chat-policy-prod',
    total_time: '5.6s',
    status: 'OK',
    latency_added: '38 ms',
    steps: [],
  };

  const approveAgent = async (ag: any) => {
    await apiFetch(`/v1/security/agents/${ag.id}`, {
      method: 'PUT',
      body: JSON.stringify({ approved_by: 'D. Shettar', risk_tier: 'LIMITED' }),
    });
    load();
    onNotify('Agent approved', `${ag.agent_name} moved to LIMITED risk tier`, 'success');
  };

  const exportCompliance = (label: string, fmt: 'csv' | 'json') => {
    apiFetch(`/v1/audit-logs/export?format=${fmt}`)
      .then((content) => {
        const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `inferenceos-${label.toLowerCase().replace(/\s+/g, '-')}.${fmt}`;
        a.click();
        URL.revokeObjectURL(url);
        onNotify('Compliance report exported', `${label} (${fmt.toUpperCase()}) downloaded`, 'success');
      })
      .catch(() => {});
  };

  const sampleAuditJson = `{
  "timestamp": "2023-01-07 13:58:33",
  "user": "openai",
  "eventtype": "tool_call_blocked",
  "policy_reference": "tool_call_blocked",
  "traceId": "1333657353-4857-a564-18099907258"
}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Security Center</h1>
          <p className="mt-1 text-sm text-slate-400">Monitor and manage your platform security</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-400" /> All Systems Secure
        </span>
      </div>

      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['overview', 'Overview'],
          ['access', 'Access Control'],
          ['threats', 'Threat Detection'],
          ['policies', 'Security Policies'],
          ['encryption', 'Encryption'],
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

      {subTab === 'overview' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="flex items-center gap-3.5">
              <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-400">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Security Score</div>
                <div className="text-2xl font-bold text-white">{kpis.security_score}</div>
                <div className="text-xs text-emerald-400">{kpis.score_delta}</div>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="rounded-2xl bg-violet-500/20 p-3 text-violet-300">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Blocked Threats</div>
                <div className="text-2xl font-bold text-white">{kpis.blocked_threats}</div>
                <div className="text-xs text-rose-400">↑ {kpis.threats_delta}</div>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="rounded-2xl bg-sky-500/20 p-3 text-sky-300">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Failed Logins</div>
                <div className="text-2xl font-bold text-white">{kpis.failed_logins}</div>
                <div className="text-xs text-emerald-400">{kpis.logins_delta}</div>
              </div>
            </Card>
            <Card className="flex items-center gap-3.5">
              <div className="rounded-2xl bg-amber-500/20 p-3 text-amber-300">
                <Key className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs text-slate-400">Active Sessions</div>
                <div className="text-2xl font-bold text-white">{kpis.active_sessions}</div>
                <div className="text-xs text-emerald-400">{kpis.sessions_delta}</div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Security Activity</h2>
                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Good
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400" /> Threats
                  </span>
                </div>
              </div>
              <AreaLineChart
                data={chart}
                xKey="day"
                series={[
                  { key: 'good', label: 'Good', color: '#10b981' },
                  { key: 'threats', label: 'Threats', color: '#f43f5e' },
                ]}
                yLabels={['0', '250', '500', '750']}
                height={185}
              />
            </Card>

            <Card className="lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">Recent Security Events</h2>
                <button
                  onClick={() => onNavigate('audit-logs')}
                  className="flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  View All <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-3">
                {events.map((ev: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 text-slate-200">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          ev.tone === 'emerald'
                            ? 'bg-emerald-400'
                            : ev.tone === 'rose'
                            ? 'bg-rose-400'
                            : ev.tone === 'sky'
                            ? 'bg-sky-400'
                            : 'bg-amber-400'
                        }`}
                      />
                      {ev.title}
                    </div>
                    <span className="text-slate-400">{ev.time}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      {/* Agent Governance Platform (Image 6 - integrated across Overview, Access Control, Threat Detection, Policies) */}
      {(subTab === 'overview' || subTab === 'access' || subTab === 'threats' || subTab === 'policies') && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Agent Registry */}
          <Card>
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Agent registry <span className="font-mono text-xs text-slate-400">· v1.4.2</span>
                </h3>
              </div>
              <Badge tone="violet">shadow AI · 2 detected</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-indigo-500/20 text-slate-400">
                    <th className="py-2 pr-3">Agent name</th>
                    <th className="py-2 pr-3">Owner</th>
                    <th className="py-2 pr-3">Risk tier</th>
                    <th className="py-2">Approved-by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-500/10">
                  {agents.map((ag: any) => {
                    const isPending = ag.risk_tier.includes('PENDING');
                    return (
                      <tr key={ag.id} className={isPending ? 'bg-amber-500/10' : ''}>
                        <td className="py-2.5 pr-3 font-mono text-white">{ag.agent_name}</td>
                        <td className="py-2.5 pr-3 text-slate-300">{ag.owner}</td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`font-mono font-semibold ${
                              ag.risk_tier.startsWith('HIGH')
                                ? 'text-rose-400'
                                : ag.risk_tier === 'LIMITED'
                                ? 'text-amber-300'
                                : 'text-emerald-400'
                            }`}
                          >
                            {ag.risk_tier}
                          </span>
                        </td>
                        <td className="py-2.5">
                          {ag.approved_by === 'in review' ? (
                            <button
                              onClick={() => approveAgent(ag)}
                              className="rounded-lg bg-amber-500/20 px-2 py-0.5 font-medium text-amber-300 hover:bg-amber-500/35"
                            >
                              Approve now
                            </button>
                          ) : (
                            <span className="text-slate-300">{ag.approved_by}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Policy Engine Packs */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Policy engine <span className="text-xs font-normal text-slate-400">· packs</span>
              </h3>
              <Badge tone="slate">12 policies attached</Badge>
            </div>
            <div className="space-y-3.5">
              {packs.map((p: any) => (
                <div key={p.name} className="rounded-xl border border-indigo-500/20 bg-[#0a0d23] p-3">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">{p.name}</span>
                    <span className={p.tone === 'emerald' ? 'text-emerald-400' : 'text-violet-300'}>
                      {p.label}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        p.tone === 'emerald' ? 'bg-emerald-400' : 'bg-violet-500'
                      }`}
                      style={{ width: `${p.coverage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Runtime Enforcement Live */}
          <Card>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                Runtime enforcement <span className="text-xs font-normal text-emerald-400">· live</span>
              </h3>
              <span className="font-mono text-xs text-slate-400">Latency added · {runtime.latency_added}</span>
            </div>
            <div className="rounded-xl border border-indigo-500/20 bg-[#090c20] p-4 font-mono text-xs">
              <div className="mb-3 flex items-center justify-between text-slate-200">
                <span>Invocation [{runtime.invocation}]</span>
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">{runtime.total_time}</span>
                  <Badge tone="emerald">OK</Badge>
                </div>
              </div>
              <div className="space-y-2.5 border-l border-indigo-500/30 pl-4">
                {(runtime.steps || []).map((st: any) => (
                  <div key={st.name} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">{st.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400">{st.duration}</span>
                        <Badge tone={st.status === 'BLOCKED' ? 'rose' : 'emerald'}>{st.status}</Badge>
                      </div>
                    </div>
                    {st.meta?.length > 0 && (
                      <div className="flex gap-1.5">
                        {st.meta.map((m: string) => (
                          <span key={m} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                            {m}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Audit log export */}
          <Card className="flex flex-col justify-between">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">
                  Audit log <span className="text-xs font-normal text-slate-400">· export</span>
                </h3>
                <span className="text-xs text-slate-400">30-day retention</span>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-indigo-500/20 bg-[#080b1e] p-3.5 font-mono text-[11px] leading-relaxed text-slate-300">
                {sampleAuditJson}
              </pre>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => exportCompliance('NIST RMF', 'csv')}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-[#101432] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400"
              >
                <Download className="h-3.5 w-3.5" /> NIST RMF · CSV
              </button>
              <button
                onClick={() => exportCompliance('EU AI ACT', 'csv')}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-[#101432] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400"
              >
                <Download className="h-3.5 w-3.5" /> EU AI ACT · PDF
              </button>
              <button
                onClick={() => exportCompliance('ISO 42001', 'json')}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-[#101432] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400"
              >
                <Download className="h-3.5 w-3.5" /> ISO 42001 · JSON
              </button>
            </div>
          </Card>
        </div>
      )}

      {subTab === 'encryption' && (
        <Card>
          <h3 className="mb-4 text-base font-semibold text-white">Cryptographic &amp; Transport Security</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              { title: 'TLS 1.3 Transit', desc: 'All provider & gateway endpoints enforce TLS 1.3 with HSTS.' },
              { title: 'AES-256-GCM Vault', desc: 'Provider API keys & workspace tokens encrypted at rest.' },
              { title: 'Zero-Retention Mode', desc: 'Optional PII scrubbing prior to upstream model dispatch.' },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-indigo-500/20 bg-[#0a0d23] p-4">
                <div className="mb-1.5 flex items-center gap-2 font-semibold text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> {item.title}
                </div>
                <p className="text-xs text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
