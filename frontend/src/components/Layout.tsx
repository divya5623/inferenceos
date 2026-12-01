import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Boxes,
  ChevronRight,
  Command,
  Database,
  DollarSign,
  Eye,
  FileText,
  Gauge,
  GitBranch,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Moon,
  Route,
  Search,
  ServerCog,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Terminal,
  Trophy,
  Workflow,
  X,
} from 'lucide-react';
import { DocsTab, PageId, SettingsTab } from '../types';
import { BrandCubeIcon } from './Illustrations';

interface NavEntry {
  id: PageId;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'command-center', label: 'Command Center', icon: Command },
  { id: 'playground', label: 'Playground', icon: Terminal },
  { id: 'routing', label: 'Routing', icon: GitBranch },
  { id: 'workflow', label: 'Workflow', icon: Workflow },
  { id: 'tracing', label: 'Tracing', icon: Route },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'benchmarking', label: 'Benchmarking', icon: Gauge },
  { id: 'observability', label: 'Observability', icon: Eye },
  { id: 'semantic-cache', label: 'Semantic Cache', icon: Database },
  { id: 'cost-optimization', label: 'Cost Optimization', icon: DollarSign },
  { id: 'model-registry', label: 'Model Registry', icon: Boxes },
  { id: 'prompt-management', label: 'Prompt Management', icon: Sparkles },
  { id: 'ai-evaluation', label: 'AI Evaluation', icon: Trophy },
  { id: 'provider-health', label: 'Provider Health', icon: HeartPulse },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'audit-logs', label: 'Audit Logs', icon: FileText },
  { id: 'admin', label: 'Admin', icon: ServerCog },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'docs', label: 'Docs', icon: BookOpen },
];

interface QuickDestination {
  label: string;
  section: string;
  page: PageId;
  settingsTab?: SettingsTab;
  docsTab?: DocsTab;
}

const QUICK_DESTINATIONS: QuickDestination[] = [
  { label: 'Dashboard Overview', section: 'Core', page: 'dashboard' },
  { label: 'AI Workflow Command Center', section: 'Command', page: 'command-center' },
  { label: 'AI Playground', section: 'Core', page: 'playground' },
  { label: 'Model Routing & Intelligent Rules', section: 'Core', page: 'routing' },
  { label: 'Workflow Automation', section: 'Automation', page: 'workflow' },
  { label: 'Request Tracing', section: 'Telemetry', page: 'tracing' },
  { label: 'Analytics & Insights', section: 'Core', page: 'analytics' },
  { label: 'Benchmarking & Evaluation', section: 'Core', page: 'benchmarking' },
  { label: 'Observability & Logs', section: 'Core', page: 'observability' },
  { label: 'Semantic Cache', section: 'Optimization', page: 'semantic-cache' },
  { label: 'Cost Optimization', section: 'Optimization', page: 'cost-optimization' },
  { label: 'Model Registry', section: 'AI & Models', page: 'model-registry' },
  { label: 'Prompt Management', section: 'AI & Models', page: 'prompt-management' },
  { label: 'AI Evaluation', section: 'AI & Models', page: 'ai-evaluation' },
  { label: 'Provider Health', section: 'Infrastructure', page: 'provider-health' },
  { label: 'Security Center & Agent Governance', section: 'Governance', page: 'security' },
  { label: 'Audit Logs & Compliance Export', section: 'Governance', page: 'audit-logs' },
  { label: 'System Administration', section: 'Admin', page: 'admin' },
  { label: 'General Settings', section: 'Settings', page: 'settings', settingsTab: 'general' },
  { label: 'AI Providers Configuration', section: 'Settings', page: 'settings', settingsTab: 'providers' },
  { label: 'API Key Management', section: 'Settings', page: 'settings', settingsTab: 'api-keys' },
  { label: 'Team & Access Management', section: 'Settings', page: 'settings', settingsTab: 'team' },
  { label: 'Billing & Usage', section: 'Settings', page: 'settings', settingsTab: 'billing' },
  { label: 'Cache Management (Redis)', section: 'Settings', page: 'settings', settingsTab: 'cache' },
  { label: 'Rate Limit Configuration', section: 'Settings', page: 'settings', settingsTab: 'rate-limits' },
  { label: 'Documentation & Quick Start', section: 'Docs', page: 'docs', docsTab: 'documentation' },
  { label: 'API Reference', section: 'Docs', page: 'docs', docsTab: 'api-reference' },
  { label: 'About InferenceOS', section: 'Docs', page: 'docs', docsTab: 'about' },
  { label: 'Real Functionality Flow', section: 'Docs', page: 'docs', docsTab: 'architecture' },
  { label: 'Help & Support', section: 'Docs', page: 'docs', docsTab: 'support' },
];

export const Layout: React.FC<{
  activePage: PageId;
  onNavigate: (page: PageId, opts?: { settingsTab?: SettingsTab; docsTab?: DocsTab }) => void;
  theme: 'dark' | 'light';
  onToggleTheme: (next: 'dark' | 'light') => void;
  children: React.ReactNode;
}> = ({ activePage, onNavigate, theme, onToggleTheme, children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QUICK_DESTINATIONS.slice(0, 7);
    return QUICK_DESTINATIONS.filter(
      (d) => d.label.toLowerCase().includes(q) || d.section.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const SidebarBody = () => (
    <div className="flex h-full flex-col justify-between px-3 py-4">
      <div>
        <button
          onClick={() => {
            onNavigate('dashboard');
            setMobileOpen(false);
          }}
          className="mb-5 flex w-full items-center gap-2.5 px-2 text-left"
        >
          <BrandCubeIcon className="h-8 w-8 shrink-0" />
          <span className="text-lg font-bold tracking-tight text-white">InferenceOS</span>
        </button>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  setMobileOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                  isActive
                    ? 'ios-sidebar-active text-white'
                    : 'text-slate-300/85 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          System Healthy
        </div>
        <p className="mt-0.5 text-[11px] text-slate-400">All systems operational</p>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-[#060818] text-slate-100">
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/3 h-96 w-96 rounded-full bg-indigo-600/15 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-violet-600/12 blur-[140px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-indigo-500/15 bg-[#080b20]/95 backdrop-blur-xl lg:block">
        <SidebarBody />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 h-full w-64 border-r border-indigo-500/20 bg-[#080b20]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-indigo-500/15 bg-[#070a1e]/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex flex-1 items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-indigo-500/25 bg-[#0e1330] p-2 text-slate-300 hover:text-white lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search anything..."
                className="w-full rounded-xl border border-indigo-500/20 bg-[#0d112b] py-2 pr-4 pl-10 text-sm text-slate-100 placeholder-slate-400 focus:border-violet-500 focus:outline-none"
              />
              {searchFocused && (
                <div className="ios-card absolute top-full left-0 z-40 mt-2 w-full rounded-xl p-2 shadow-2xl">
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick Jump
                  </div>
                  <div className="max-h-72 space-y-0.5 overflow-y-auto">
                    {searchResults.map((dest) => (
                      <button
                        key={`${dest.page}-${dest.label}`}
                        onMouseDown={() => {
                          onNavigate(dest.page, {
                            settingsTab: dest.settingsTab,
                            docsTab: dest.docsTab,
                          });
                          setSearchQuery('');
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-slate-200 hover:bg-violet-500/20"
                      >
                        <span>{dest.label}</span>
                        <span className="flex items-center gap-1 text-[11px] text-slate-400">
                          {dest.section}
                          <ChevronRight className="h-3 w-3" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleTheme('light')}
              title="Light mode"
              className={`rounded-lg p-2 transition ${
                theme === 'light' ? 'bg-violet-500/20 text-amber-300' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              onClick={() => onToggleTheme('dark')}
              title="Dark mode"
              className={`rounded-lg p-2 transition ${
                theme === 'dark' ? 'bg-violet-500/20 text-violet-300' : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Moon className="h-4 w-4" />
            </button>

            <div className="relative ml-1">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-400/40 bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-md"
                title="Divya Shettar (Owner)"
              >
                DS
              </button>
              {profileOpen && (
                <div className="ios-card absolute right-0 mt-2 w-56 rounded-xl p-3 shadow-2xl">
                  <div className="border-b border-indigo-500/20 pb-2.5">
                    <div className="text-sm font-semibold text-white">Divya Shettar</div>
                    <div className="text-xs text-slate-400">divyashettar256@gmail.com</div>
                  </div>
                  <div className="mt-2 space-y-1">
                    <button
                      onClick={() => {
                        onNavigate('settings', { settingsTab: 'team' });
                        setProfileOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/10"
                    >
                      Team & Access Management
                    </button>
                    <button
                      onClick={() => {
                        onNavigate('settings', { settingsTab: 'api-keys' });
                        setProfileOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/10"
                    >
                      API Key Management
                    </button>
                    <button
                      onClick={() => {
                        onNavigate('settings', { settingsTab: 'billing' });
                        setProfileOpen(false);
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/10"
                    >
                      Billing & Usage
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
