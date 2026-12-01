import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  CreditCard,
  Database,
  Download,
  Gauge,
  GitBranch,
  HelpCircle,
  Key,
  Lock,
  Mail,
  MessageSquare,
  Play,
  Search,
  Send,
  Star,
  User,
} from 'lucide-react';
import { apiFetch } from '../api';
import { MiniSparkline } from '../components/Charts';
import { IsometricServerIllustration } from '../components/Illustrations';
import { Badge, Card, Modal } from '../components/ui';
import { DocsTab, PageId, SettingsTab } from '../types';

const DOC_SECTIONS = [
  'Getting Started',
  'Architecture',
  'API Reference',
  'Authentication',
  'Provider Integration',
  'Routing Guide',
  'Benchmarking',
  'Troubleshooting',
  'FAQ',
];

const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/health',
    desc: 'Health check endpoint',
    sampleRes: '{ "status": "healthy", "system": "All systems operational", "version": "1.4.2" }',
  },
  {
    method: 'POST',
    path: '/v1/chat/completions',
    desc: 'Generate AI response',
    sampleRes: '{ "routed_model": "gpt-4o", "strategy_used": "Cost-Aware Routing", "results": [...] }',
  },
  {
    method: 'GET',
    path: '/v1/analytics',
    desc: 'Get analytics data',
    sampleRes: '{ "range": "24h", "latency_trend": [...], "cache_performance": { "hit_rate": 87.3 } }',
  },
  {
    method: 'POST',
    path: '/v1/benchmark/run',
    desc: 'Run benchmark test',
    sampleRes: '{ "throughput": 842, "avg_latency": 387, "error_rate": 0.12, "cache_hit_rate": 89.7 }',
  },
  {
    method: 'GET',
    path: '/v1/providers',
    desc: 'Get provider status',
    sampleRes: '[{ "id": "openai", "uptime": 99.8, "latency_ms": 42, "status": "Online" }, ...]',
  },
];

const FAQS = [
  {
    q: 'How does InferenceOS choose the best model?',
    a: 'Our Smart Routing Engine evaluates your active policy (Cost-Aware, Latency-Aware, or Weighted Balanced), prompt complexity, and real-time provider health before dispatching.',
  },
  {
    q: 'Is my data secure?',
    a: 'Yes. All API keys are AES-256 encrypted, TLS 1.3 is enforced end-to-end, and Runtime Enforcement blocks unauthorized tool calls with EU AI Act and NIST RMF auditing.',
  },
  {
    q: 'How can I reduce costs?',
    a: 'Enable Cost-Optimized routing and Redis semantic caching in Settings. Teams regularly achieve 40%+ cost savings with an 87%+ cache hit rate.',
  },
  {
    q: 'What are the rate limits?',
    a: 'Default global limits are 600 req/min, 10,000 req/hr, and 200 concurrent requests—all customizable per endpoint in Settings → Rate Limits.',
  },
];

export const DocsPage: React.FC<{
  activeTab: DocsTab;
  onTabChange: (tab: DocsTab) => void;
  onNavigate: (page: PageId, opts?: { settingsTab?: SettingsTab }) => void;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ activeTab, onTabChange, onNavigate, onNotify }) => {
  const [docSearch, setDocSearch] = useState('');
  const [docSection, setDocSection] = useState('Getting Started');
  const [epSearch, setEpSearch] = useState('');
  const [expandedEp, setExpandedEp] = useState<string | null>('/health');
  const [liveTestRes, setLiveTestRes] = useState<Record<string, string>>({});
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [supportOpen, setSupportOpen] = useState(false);
  const [ticket, setTicket] = useState({ subject: '', email: 'divyashettar256@gmail.com', priority: 'Normal', message: '' });

  const testEndpoint = async (path: string, method: string) => {
    try {
      const res =
        method === 'GET'
          ? await apiFetch(path)
          : await apiFetch(path, {
              method: 'POST',
              body: JSON.stringify(
                path.includes('chat')
                  ? { prompt: 'Hello InferenceOS!', models: ['gpt-4o'] }
                  : { test_type: 'Concurrent Load', users: 500, duration: '1 min' }
              ),
            });
      setLiveTestRes((prev) => ({ ...prev, [path]: JSON.stringify(res, null, 2) }));
      onNotify(`${method} ${path}`, 'Live API response received', 'success');
    } catch (e: any) {
      setLiveTestRes((prev) => ({ ...prev, [path]: e.message }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Sub-tabs */}
      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['documentation', 'Documentation'],
          ['api-reference', 'API Reference'],
          ['about', 'About InferenceOS'],
          ['architecture', 'Architecture Flow'],
          ['support', 'Help & Support'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => onTabChange(id as DocsTab)}
            className={`border-b-2 pb-2.5 font-medium transition ${
              activeTab === id
                ? 'border-violet-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── PANEL 11: Documentation ── */}
      {activeTab === 'documentation' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <BookOpen className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Documentation</h1>
                <p className="text-sm text-slate-400">Everything you need to get started with InferenceOS</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                  placeholder="Search documentation..."
                  className="rounded-xl border border-indigo-500/25 bg-[#0c1028] py-2 pr-3 pl-8 text-xs text-white"
                />
              </div>
              <button
                onClick={() => {
                  window.print();
                  onNotify('PDF Export ready', 'Use Print → Save as PDF', 'info');
                }}
                className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Download className="h-3.5 w-3.5" /> Download PDF
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-3">
              <div className="space-y-1">
                {DOC_SECTIONS.filter((s) => s.toLowerCase().includes(docSearch.toLowerCase())).map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      if (s === 'API Reference') onTabChange('api-reference');
                      else if (s === 'Architecture') onTabChange('architecture');
                      else setDocSection(s);
                    }}
                    className={`block w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                      docSection === s
                        ? 'ios-sidebar-active font-semibold text-white'
                        : 'text-slate-300 hover:bg-white/5'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Card>

            <div className="space-y-5 lg:col-span-9">
              <div className="ios-hero-gradient flex flex-col items-center justify-between gap-6 rounded-2xl p-6 md:flex-row">
                <IsometricServerIllustration className="h-32 w-44 shrink-0" />
                <div>
                  <h2 className="text-xl font-bold text-white">Welcome to InferenceOS</h2>
                  <p className="mt-1.5 text-sm text-slate-300">
                    Intelligent AI Inference Routing, Reliability and Optimization Platform.
                  </p>
                  <button
                    onClick={() => onNavigate('playground')}
                    className="ios-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  >
                    Quick Start Guide <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <Card>
                <h3 className="text-base font-semibold text-white">Quick Start</h3>
                <p className="mb-4 text-xs text-slate-400">Get up and running in 5 minutes ({docSection})</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { step: 1, title: 'Install & Run', desc: 'Start the platform with Docker', action: () => onTabChange('architecture') },
                    { step: 2, title: 'Configure Providers', desc: 'Add your API keys', action: () => onNavigate('settings', { settingsTab: 'providers' }) },
                    { step: 3, title: 'Make a Request', desc: 'Use the playground', action: () => onNavigate('playground') },
                    { step: 4, title: 'Explore Analytics', desc: 'View your metrics', action: () => onNavigate('analytics') },
                  ].map((item) => (
                    <button
                      key={item.step}
                      onClick={item.action}
                      className="rounded-xl border border-indigo-500/20 bg-[#0b0e26] p-4 text-center transition hover:border-violet-400"
                    >
                      <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-bold text-white">
                        {item.step}
                      </div>
                      <div className="text-sm font-semibold text-white">{item.title}</div>
                      <div className="mt-1 text-xs text-slate-400">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ── PANEL 12: API Reference ── */}
      {activeTab === 'api-reference' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <Code2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">API Reference</h1>
                <p className="text-sm text-slate-400">Complete API documentation for InferenceOS</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-xl border border-indigo-500/25 bg-[#0c1028] px-3 py-2 font-mono text-xs text-slate-300">
                Base URL <strong className="text-white">http://localhost:8000</strong>
              </span>
              <button
                onClick={() => onNavigate('playground')}
                className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                Try in Playground <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <Card>
            <h2 className="mb-1 text-base font-semibold text-white">Overview</h2>
            <p className="text-sm text-slate-300">
              InferenceOS provides a RESTful API to manage routing, analyze performance and access AI model inference services.
            </p>
          </Card>

          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-white">Key Endpoints</h2>
              <input
                value={epSearch}
                onChange={(e) => setEpSearch(e.target.value)}
                placeholder="Search endpoints..."
                className="rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-1.5 text-xs text-white"
              />
            </div>

            <div className="space-y-3">
              {API_ENDPOINTS.filter(
                (e) => e.path.includes(epSearch.toLowerCase()) || e.desc.toLowerCase().includes(epSearch.toLowerCase())
              ).map((ep) => {
                const open = expandedEp === ep.path;
                return (
                  <div key={ep.path} className="rounded-xl border border-indigo-500/20 bg-[#0a0d23]">
                    <div
                      onClick={() => setExpandedEp(open ? null : ep.path)}
                      className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <Badge tone={ep.method === 'GET' ? 'emerald' : ep.path.includes('benchmark') ? 'amber' : 'violet'}>
                          {ep.method}
                        </Badge>
                        <code className="font-mono text-sm font-semibold text-white">{ep.path}</code>
                      </div>
                      <span className="text-xs text-slate-400">{ep.desc}</span>
                    </div>
                    {open && (
                      <div className="border-t border-indigo-500/15 px-4 py-3 text-xs">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-slate-400">Live Endpoint Tester</span>
                          <button
                            onClick={() => testEndpoint(ep.path, ep.method)}
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1 font-semibold text-white hover:bg-violet-500"
                          >
                            <Play className="h-3 w-3 fill-current" /> Send Request
                          </button>
                        </div>
                        <pre className="max-h-48 overflow-auto rounded-lg bg-[#060816] p-3 font-mono text-[11px] text-emerald-300">
                          {liveTestRes[ep.path] || ep.sampleRes}
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ── PANEL 13 + IMAGE 4: About / Learn More ── */}
      {activeTab === 'about' && (
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-amber-500/20 p-2.5 text-amber-300">
              <Star className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">About InferenceOS</h1>
              <p className="text-sm text-slate-400">Building the next generation of AI infrastructure</p>
            </div>
          </div>

          <div className="ios-hero-gradient rounded-2xl p-6 sm:p-8">
            <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-bold text-white">InferenceOS</h2>
                <p className="mt-1 text-sm font-medium text-indigo-200">
                  Intelligent AI Inference Routing, Reliability &amp; Optimization Platform.
                </p>
                <p className="mt-3 text-xs leading-relaxed text-slate-300">
                  A production-ready platform for intelligent AI routing, performance monitoring and cost optimization across multiple AI providers.
                </p>
                <button
                  onClick={() => onTabChange('architecture')}
                  className="ios-btn-primary mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                >
                  Our Mission <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex justify-center lg:col-span-4">
                <IsometricServerIllustration className="h-40 w-52" />
              </div>
              <div className="space-y-2.5 rounded-2xl border border-indigo-500/20 bg-[#0a0d23]/80 p-4 lg:col-span-3">
                <div className="text-sm font-semibold text-white">Key Features</div>
                {[
                  'Intelligent Model Routing',
                  'Multi-Provider Support',
                  'Real-time Analytics',
                  'Enterprise Reliability',
                  'Cost Optimization',
                ].map((feat) => (
                  <div key={feat} className="flex items-center gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { val: '50K+', label: 'Total Requests', color: 'text-sky-400' },
              { val: '99.9%', label: 'Uptime', color: 'text-emerald-400' },
              { val: '40%+', label: 'Cost Savings', color: 'text-amber-300' },
              { val: '< 500ms', label: 'Avg Latency', color: 'text-violet-300' },
            ].map((s) => (
              <Card key={s.label} className="text-center">
                <div className={`text-2xl font-extrabold ${s.color}`}>{s.val}</div>
                <div className="mt-1 text-xs text-slate-400">{s.label}</div>
              </Card>
            ))}
          </div>

          {/* Image 4: Built for teams, not just experiments. */}
          <div className="pt-2">
            <h2 className="mb-5 text-center text-xl font-bold text-white">
              Built for teams, not just experiments.
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: 'Workspaces',
                  desc: 'Separate projects, teams and environments',
                  icon: Boxes,
                  tone: 'text-sky-400 bg-sky-500/15',
                  onClick: () => onNavigate('settings', { settingsTab: 'general' }),
                },
                {
                  title: 'Permissions',
                  desc: 'Role-based access control across teams',
                  icon: Lock,
                  tone: 'text-emerald-400 bg-emerald-500/15',
                  onClick: () => onNavigate('settings', { settingsTab: 'team' }),
                },
                {
                  title: 'API Keys',
                  desc: 'Multiple scoped keys per workspace',
                  icon: Key,
                  tone: 'text-violet-400 bg-violet-500/15',
                  onClick: () => onNavigate('settings', { settingsTab: 'api-keys' }),
                },
                {
                  title: 'Rate Limits',
                  desc: 'Prevent overuse, protect budgets',
                  icon: Gauge,
                  tone: 'text-amber-400 bg-amber-500/15',
                  onClick: () => onNavigate('settings', { settingsTab: 'rate-limits' }),
                },
                {
                  title: 'Usage & Agent Traces',
                  desc: 'Live dashboards, step-by-step agent observability',
                  icon: Activity,
                  tone: 'text-cyan-400 bg-cyan-500/15',
                  onClick: () => onNavigate('observability'),
                },
                {
                  title: 'Billing',
                  desc: 'Per-team cost breakdown and analysis',
                  icon: CreditCard,
                  tone: 'text-slate-300 bg-slate-500/15',
                  onClick: () => onNavigate('settings', { settingsTab: 'billing' }),
                },
              ].map((b) => {
                const Icon = b.icon;
                return (
                  <Card
                    key={b.title}
                    className="cursor-pointer transition hover:border-violet-400/50"
                  >
                    <button onClick={b.onClick} className="w-full text-left">
                      <div className="flex items-center gap-3.5">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-full ${b.tone}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="text-base font-bold text-white">{b.title}</div>
                      </div>
                      <p className="mt-4 border-t border-indigo-500/15 pt-3 text-xs text-slate-400">{b.desc}</p>
                    </button>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── PANEL 15: Real Functionality Flow ── */}
      {activeTab === 'architecture' && (
        <Card className="space-y-6 p-6 sm:p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-white">From Request to Intelligence — The Complete Flow</h1>
            <p className="mt-1 text-sm text-slate-400">End-to-end execution lifecycle inside InferenceOS</p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {[
              { title: 'User Sends Request', icon: User, tone: 'text-violet-300 bg-violet-500/20' },
              { title: 'Auth & Validation', icon: Lock, tone: 'text-sky-300 bg-sky-500/20' },
              { title: 'Smart Routing Engine', icon: GitBranch, tone: 'text-indigo-300 bg-indigo-500/20' },
              { title: 'AI Providers (OpenAI, Claude, Gemini...)', icon: Cpu, tone: 'text-cyan-300 bg-cyan-500/20' },
              { title: 'Cache (Redis)', icon: Database, tone: 'text-emerald-300 bg-emerald-500/20' },
              { title: 'Track & Analyze', icon: Activity, tone: 'text-teal-300 bg-teal-500/20' },
              { title: 'Deliver Response', icon: CheckCircle2, tone: 'text-emerald-400 bg-emerald-500/20' },
            ].map((step, idx) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="flex flex-col items-center rounded-2xl border border-indigo-500/20 bg-[#0b0e26] p-4 text-center"
                >
                  <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${step.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="text-[11px] font-mono text-violet-400">Step {idx + 1}</div>
                  <div className="mt-1 text-xs font-semibold text-white">{step.title}</div>
                </div>
              );
            })}
          </div>

          <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-5 text-center">
            <div className="flex items-center justify-center gap-2 text-base font-bold text-emerald-300">
              <CheckCircle2 className="h-5 w-5" /> A Complete, Production-Ready AI Infrastructure Platform
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Built with ❤️ using React, FastAPI and modern cloud technologies
            </p>
          </div>
        </Card>
      )}

      {/* ── PANEL 21: Help & Support ── */}
      {activeTab === 'support' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-500/20 p-2.5 text-violet-300">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Help &amp; Support</h1>
                <p className="text-sm text-slate-400">Get help, find resources and contact us</p>
              </div>
            </div>
            <button
              onClick={() => setSupportOpen(true)}
              className="ios-btn-primary rounded-xl px-4 py-2 text-xs font-semibold text-white"
            >
              Contact Support
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card className="text-center">
              <BookOpen className="mx-auto mb-2.5 h-7 w-7 text-sky-400" />
              <div className="font-bold text-white">Documentation</div>
              <p className="mt-1 text-xs text-slate-400">Complete guides &amp; API docs</p>
              <button
                onClick={() => onTabChange('documentation')}
                className="mt-4 inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-[#14193d] px-4 py-1.5 text-xs font-semibold text-sky-300 hover:border-violet-400"
              >
                View Docs <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>
            <Card className="text-center">
              <MessageSquare className="mx-auto mb-2.5 h-7 w-7 text-violet-400" />
              <div className="font-bold text-white">Community</div>
              <p className="mt-1 text-xs text-slate-400">Join our developer community</p>
              <button
                onClick={() => onNotify('Discord Invite', 'Opening InferenceOS Developer Community', 'info')}
                className="mt-4 inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-[#14193d] px-4 py-1.5 text-xs font-semibold text-violet-300 hover:border-violet-400"
              >
                Join Discord <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>
            <Card className="text-center">
              <Mail className="mx-auto mb-2.5 h-7 w-7 text-emerald-400" />
              <div className="font-bold text-white">Get Help</div>
              <p className="mt-1 text-xs text-slate-400">Reach out to our team</p>
              <button
                onClick={() => setSupportOpen(true)}
                className="mt-4 inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-[#14193d] px-4 py-1.5 text-xs font-semibold text-emerald-300 hover:border-violet-400"
              >
                Contact Us <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">FAQs</h2>
                <span className="text-xs text-sky-400">View All →</span>
              </div>
              <div className="space-y-2.5">
                {FAQS.map((f, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={f.q} className="rounded-xl border border-indigo-500/20 bg-[#0b0e26]">
                      <button
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-white"
                      >
                        <span>{f.q}</span>
                        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && <div className="border-t border-indigo-500/15 px-4 py-3 text-xs text-slate-300">{f.a}</div>}
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="flex flex-col justify-between lg:col-span-5">
              <div>
                <h2 className="mb-3 text-base font-semibold text-white">Status</h2>
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> All Systems Operational
                </div>
                <div className="mt-2 text-lg font-bold text-white">99.9% uptime</div>
                <div className="text-xs text-slate-400">Last updated: 2 min ago</div>
              </div>
              <div className="mt-4">
                <MiniSparkline values={[99.8, 99.9, 99.9, 100, 99.9, 99.95, 99.9, 100]} color="#10b981" height={58} />
              </div>
            </Card>
          </div>
        </div>
      )}

      <Modal open={supportOpen} title="Contact Support" subtitle="Our engineering team responds within 2 hours" onClose={() => setSupportOpen(false)}>
        <div className="space-y-3.5">
          <input
            value={ticket.subject}
            onChange={(e) => setTicket({ ...ticket, subject: e.target.value })}
            placeholder="Subject"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <input
            value={ticket.email}
            onChange={(e) => setTicket({ ...ticket, email: e.target.value })}
            placeholder="Your email"
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] px-3 py-2 text-sm text-white"
          />
          <textarea
            rows={4}
            value={ticket.message}
            onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
            placeholder="Describe how we can help..."
            className="w-full rounded-xl border border-indigo-500/25 bg-[#0b0e26] p-3 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setSupportOpen(false)} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300">
              Cancel
            </button>
            <button
              onClick={async () => {
                if (!ticket.subject.trim() || !ticket.message.trim()) return;
                const res = await apiFetch('/v1/support/ticket', {
                  method: 'POST',
                  body: JSON.stringify(ticket),
                });
                setSupportOpen(false);
                setTicket({ ...ticket, subject: '', message: '' });
                onNotify('Support ticket created', res.message, 'success');
              }}
              className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              <Send className="h-3.5 w-3.5" /> Submit Ticket
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
