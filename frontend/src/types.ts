export type PageId =
  | 'dashboard'
  | 'command-center'
  | 'playground'
  | 'routing'
  | 'workflow'
  | 'tracing'
  | 'analytics'
  | 'benchmarking'
  | 'observability'
  | 'semantic-cache'
  | 'cost-optimization'
  | 'model-registry'
  | 'prompt-management'
  | 'ai-evaluation'
  | 'provider-health'
  | 'security'
  | 'audit-logs'
  | 'admin'
  | 'settings'
  | 'docs';

export type SettingsTab =
  | 'general'
  | 'providers'
  | 'routing'
  | 'api-keys'
  | 'team'
  | 'billing'
  | 'cache'
  | 'rate-limits'
  | 'security'
  | 'notifications'
  | 'integrations'
  | 'advanced';

export type DocsTab =
  | 'documentation'
  | 'api-reference'
  | 'about'
  | 'architecture'
  | 'support';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
}
