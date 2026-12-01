import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  DollarSign,
  GitBranch,
  Info,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { apiFetch } from '../api';
import { AreaLineChart, MiniSparkline } from '../components/Charts';
import { Badge, Card } from '../components/ui';
import { PageId } from '../types';

export const CommandCenterPage: React.FC<{
  onNavigate: (page: PageId) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNavigate, onNotify }) => {
  const [period, setPeriod] = useState('This month');
  const [data, setData] = useState<any>(null);

  const load = () => {
    apiFetch(`/v1/command-center?period=${encodeURIComponent(period)}`).then(setData).catch(() => {});
  };

  useEffect(() => {
    load();
  }, [period]);

  const kpis = data?.kpis || {
    monthly_spend: '$48,320',
    spend_delta: '12.4% vs last month',
    workflow_health: '98.6%',
    health_delta: '2.1% vs last week',
    approval_rate: '94%',
    approval_delta: '3.4% vs last week',
    active_agents: 18,
    agents_delta: '2 vs last week',
  };

  const approvals = data?.approvals || [];
  const costPulse = data?.cost_pulse || [];
  const agentHealth = data?.agent_health || [];
  const alerts = data?.alerts || [];

  const handleApprove = async (ap: any) => {
    const nextStatus = ap.status === 'Approved' ? 'Needs review' : 'Approved';
    await apiFetch(`/v1/command-center/approvals/${ap.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus }),
    });
    load();
    onNotify('Approval updated', `${ap.title} marked as ${nextStatus}`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">AI Workflow Command Center</h1>
          <p className="mt-1 text-sm text-slate-400">
            Monitor routing, quality, approvals, cost, and agent health in one place.
          </p>
        </div>
        <button
          onClick={() => onNavigate('workflow')}
          className="ios-btn-primary flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
        >
          Open Console <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-indigo-500/20 p-3 text-sky-300">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Monthly spend</div>
            <div className="text-2xl font-bold text-white">{kpis.monthly_spend}</div>
            <div className="text-xs text-emerald-400">↗ {kpis.spend_delta}</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-sky-500/20 p-3 text-sky-300">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Workflow health</div>
            <div className="text-2xl font-bold text-white">{kpis.workflow_health}</div>
            <div className="text-xs text-emerald-400">↗ {kpis.health_delta}</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-emerald-500/20 p-3 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Approval rate</div>
            <div className="text-2xl font-bold text-white">{kpis.approval_rate}</div>
            <div className="text-xs text-emerald-400">↗ {kpis.approval_delta}</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3.5">
          <div className="rounded-2xl bg-violet-500/20 p-3 text-violet-300">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Active agents</div>
            <div className="text-2xl font-bold text-white">{kpis.active_agents}</div>
            <div className="text-xs text-emerald-400">↗ {kpis.agents_delta}</div>
          </div>
        </Card>
      </div>

      {/* Main Grid: Workflow routing map + Approval queue + Cost pulse */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Workflow routing map */}
        <Card className="flex flex-col justify-between lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Workflow routing map</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> Live
            </span>
          </div>

          {/* Interactive Sankey / Multi-stage SVG Flow */}
          <div className="overflow-x-auto">
            <svg viewBox="0 0 640 245" className="w-full min-w-[480px]">
              <defs>
                <linearGradient id="primaryPath" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="secondaryPath" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#818cf8" stopOpacity="0.8" />
                </linearGradient>
                <linearGradient id="fallbackPath" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.7" />
                </linearGradient>
              </defs>

              {/* Stage Labels */}
              {['Intake', 'Classify', 'Review', 'Fallback', 'Deliver'].map((lbl, i) => (
                <text key={lbl} x={68 + i * 125} y={24} textAnchor="middle" className="fill-slate-300 text-[12px] font-medium">
                  {lbl}
                </text>
              ))}

              {/* Flowing ribbons */}
              <path d="M 70 72 C 130 72, 130 72, 195 72 C 255 72, 260 72, 320 72 C 380 72, 385 110, 565 110" fill="none" stroke="url(#primaryPath)" strokeWidth="18" strokeLinecap="round" opacity="0.45" />
              <path d="M 70 132 C 130 132, 130 132, 195 132 C 255 132, 260 132, 320 132 C 380 132, 445 120, 565 110" fill="none" stroke="url(#secondaryPath)" strokeWidth="10" strokeLinecap="round" opacity="0.45" />
              <path d="M 70 185 C 130 185, 130 185, 195 185 C 255 185, 340 185, 445 185 C 495 185, 520 128, 565 110" fill="none" stroke="url(#fallbackPath)" strokeWidth="6" strokeLinecap="round" opacity="0.45" />

              {/* Stage Pillars */}
              {[68, 193, 318, 443].map((x) => (
                <rect key={x} x={x - 6} y={42} width={12} height={162} rx={6} fill="#1e224b" stroke="#6366f1" strokeOpacity="0.45" />
              ))}

              {/* Percentages */}
              <text x="130" y="56" textAnchor="middle" className="fill-slate-200 text-[11px] font-semibold">68%</text>
              <text x="255" y="56" textAnchor="middle" className="fill-slate-200 text-[11px] font-semibold">72%</text>
              <text x="498" y="84" textAnchor="middle" className="fill-slate-200 text-[11px] font-semibold">91%</text>
              <text x="130" y="120" textAnchor="middle" className="fill-sky-300 text-[11px] font-semibold">22%</text>
              <text x="255" y="120" textAnchor="middle" className="fill-sky-300 text-[11px] font-semibold">18%</text>
              <text x="382" y="120" textAnchor="middle" className="fill-sky-300 text-[11px] font-semibold">46%</text>
              <text x="130" y="172" textAnchor="middle" className="fill-teal-300 text-[11px] font-semibold">10%</text>
              <text x="255" y="172" textAnchor="middle" className="fill-teal-300 text-[11px] font-semibold">10%</text>
              <text x="382" y="205" textAnchor="middle" className="fill-teal-300 text-[11px] font-semibold">63%</text>

              {/* Deliver & Fallback Icons */}
              <circle cx="568" cy="110" r="18" fill="#1e1b4b" stroke="#818cf8" strokeWidth="2.5" />
              <path d="M560 110 L566 116 L577 104" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="443" cy="185" r="12" fill="#0f292a" stroke="#2dd4bf" strokeWidth="1.8" />
              <text x="443" y="189" textAnchor="middle" className="fill-teal-300 text-[12px] font-bold">!</text>
              <text x="443" y="214" textAnchor="middle" className="fill-slate-400 text-[11px]">Fallback</text>
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-400" /> Primary path <strong>68%</strong>
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Secondary path <strong>22%</strong>
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-400" /> Fallback path <strong>10%</strong>
            </span>
          </div>
        </Card>

        {/* Right Column: Approval queue + Cost pulse */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">Approval queue</h2>
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-bold text-white">
                  {approvals.length}
                </span>
              </div>
              <button
                onClick={() => onNavigate('security')}
                className="flex items-center gap-0.5 text-xs text-slate-400 hover:text-white"
              >
                View all <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-2.5">
              {approvals.map((ap: any) => (
                <div
                  key={ap.id}
                  onClick={() => handleApprove(ap)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-[#0b0e26] px-3.5 py-2.5 transition hover:border-violet-400/50"
                  title="Click to toggle approval"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">{ap.title}</div>
                    <div className="text-xs text-slate-400">{ap.subtitle}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        ap.status === 'Approved'
                          ? 'emerald'
                          : ap.status === 'Escalated'
                          ? 'amber'
                          : 'violet'
                      }
                    >
                      {ap.status}
                    </Badge>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-500/25 text-[11px] font-bold text-indigo-200">
                      {ap.reviewer}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Cost pulse</h2>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="rounded-lg border border-indigo-500/25 bg-[#0b0e26] px-2.5 py-1 text-xs text-slate-200"
              >
                <option>This month</option>
                <option>Last quarter</option>
              </select>
            </div>
            <div className="mb-2 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-white">{kpis.monthly_spend}</span>
              <span className="text-xs text-emerald-400">↗ {kpis.spend_delta}</span>
            </div>
            <AreaLineChart
              data={costPulse}
              xKey="date"
              series={[{ key: 'spend', label: 'Daily Spend', color: '#6366f1' }]}
              yLabels={['$0', '$1K', '$2K', '$3K']}
              valuePrefix="$"
              height={145}
            />
          </Card>
        </div>
      </div>

      {/* Bottom Row: Agent health + System alerts + Deploy smarter routes */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Agent health</h2>
            <button
              onClick={() => onNavigate('security')}
              className="flex items-center gap-0.5 text-xs text-slate-400 hover:text-white"
            >
              View all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {agentHealth.map((ag: any) => (
              <div key={ag.name} className="grid grid-cols-12 items-center gap-2 rounded-xl bg-[#0b0e26] px-3 py-2">
                <div className="col-span-5">
                  <div className="text-xs font-semibold text-white">{ag.name}</div>
                  <div className="text-[11px] text-slate-400">{ag.meta}</div>
                </div>
                <div className="col-span-3 text-xs font-medium text-emerald-400">● {ag.status}</div>
                <div className="col-span-4">
                  <MiniSparkline values={ag.spark} color="#10b981" height={28} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">System alerts</h2>
            <button
              onClick={() => onNavigate('observability')}
              className="flex items-center gap-0.5 text-xs text-slate-400 hover:text-white"
            >
              View all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-3">
            {alerts.map((al: any) => (
              <div key={al.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#0b0e26] px-3.5 py-3">
                <div className="flex items-start gap-2.5">
                  {al.tone === 'amber' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  ) : (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-white">{al.title}</div>
                    <div className="text-[11px] text-slate-400">{al.detail}</div>
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('observability')}
                  className="rounded-lg border border-indigo-500/30 bg-[#14193d] px-3 py-1 text-xs font-medium text-slate-200 hover:border-violet-400"
                >
                  Review
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="ios-hero-gradient flex flex-col justify-between lg:col-span-4">
          <div>
            <h2 className="text-lg font-bold text-white">Deploy smarter routes</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              Optimize performance, cost, and reliability with intelligent routing.
            </p>
          </div>
          <button
            onClick={() => onNavigate('routing')}
            className="ios-btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white"
          >
            <GitBranch className="h-4 w-4" /> Deploy Route
          </button>
        </Card>
      </div>
    </div>
  );
};
