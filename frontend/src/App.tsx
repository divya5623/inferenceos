import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { Layout } from './components/Layout';
import { AdminPage } from './pages/AdminPage';
import { AIEvaluationPage } from './pages/AIEvaluationPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { BenchmarkingPage } from './pages/BenchmarkingPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { CostOptimizationPage } from './pages/CostOptimizationPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocsPage } from './pages/DocsPage';
import { ModelRegistryPage } from './pages/ModelRegistryPage';
import { ObservabilityPage } from './pages/ObservabilityPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { PromptManagementPage } from './pages/PromptManagementPage';
import { ProviderHealthPage } from './pages/ProviderHealthPage';
import { RoutingPage } from './pages/RoutingPage';
import { SecurityPage } from './pages/SecurityPage';
import { SemanticCachePage } from './pages/SemanticCachePage';
import { SettingsPage } from './pages/SettingsPage';
import { TracingPage } from './pages/TracingPage';
import { WorkflowPage } from './pages/WorkflowPage';
import { DocsTab, PageId, SettingsTab, ToastMessage } from './types';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [docsTab, setDocsTab] = useState<DocsTab>('documentation');
  const [playgroundPrompt, setPlaygroundPrompt] = useState<string | undefined>(undefined);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'light') {
      html.classList.remove('dark');
      html.classList.add('light');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
    }
  }, [theme]);

  const notify = useCallback(
    (title: string, description?: string, tone: 'success' | 'info' | 'warning' | 'error' = 'info') => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev, { id, title, description, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const navigate = useCallback(
    (page: PageId, opts?: { settingsTab?: SettingsTab; docsTab?: DocsTab }) => {
      setActivePage(page);
      if (opts?.settingsTab) setSettingsTab(opts.settingsTab);
      if (opts?.docsTab) setDocsTab(opts.docsTab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  return (
    <>
      <Layout
        activePage={activePage}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={(next) => setTheme(next)}
      >
        {activePage === 'dashboard' && <DashboardPage onNavigate={navigate} />}
        {activePage === 'command-center' && <CommandCenterPage onNavigate={navigate} onNotify={notify} />}
        {activePage === 'playground' && (
          <PlaygroundPage initialPrompt={playgroundPrompt} onNotify={notify} />
        )}
        {activePage === 'routing' && <RoutingPage onNotify={notify} />}
        {activePage === 'workflow' && <WorkflowPage onNavigate={navigate} onNotify={notify} />}
        {activePage === 'tracing' && <TracingPage onNotify={notify} />}
        {activePage === 'analytics' && <AnalyticsPage />}
        {activePage === 'benchmarking' && <BenchmarkingPage onNotify={notify} />}
        {activePage === 'observability' && <ObservabilityPage />}
        {activePage === 'semantic-cache' && <SemanticCachePage onNotify={notify} />}
        {activePage === 'cost-optimization' && <CostOptimizationPage onNotify={notify} />}
        {activePage === 'model-registry' && <ModelRegistryPage onNotify={notify} />}
        {activePage === 'prompt-management' && (
          <PromptManagementPage
            onRunInPlayground={(content) => {
              setPlaygroundPrompt(content);
              navigate('playground');
              notify('Loaded prompt into Playground', 'Ready to run across models', 'info');
            }}
            onNotify={notify}
          />
        )}
        {activePage === 'ai-evaluation' && <AIEvaluationPage onNotify={notify} />}
        {activePage === 'provider-health' && <ProviderHealthPage onNavigate={navigate} />}
        {activePage === 'security' && <SecurityPage onNavigate={navigate} onNotify={notify} />}
        {activePage === 'audit-logs' && <AuditLogsPage onNotify={notify} />}
        {activePage === 'admin' && <AdminPage onNotify={notify} />}
        {activePage === 'settings' && (
          <SettingsPage
            activeTab={settingsTab}
            onTabChange={setSettingsTab}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}
        {activePage === 'docs' && (
          <DocsPage
            activeTab={docsTab}
            onTabChange={setDocsTab}
            onNavigate={navigate}
            onNotify={notify}
          />
        )}
      </Layout>

      {/* Toast Stack */}
      <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="ios-card flex min-w-[260px] max-w-sm items-start gap-2.5 rounded-xl px-4 py-3 shadow-2xl"
          >
            {t.tone === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : t.tone === 'error' ? (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
            )}
            <div className="text-xs">
              <div className="font-semibold text-white">{t.title}</div>
              {t.description && <div className="mt-0.5 text-slate-300">{t.description}</div>}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
