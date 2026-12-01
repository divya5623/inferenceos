export type PageId =
  | 'dashboard'
  | 'playground'
  | 'routing'
  | 'analytics'
  | 'benchmarking'
  | 'observability'
  | 'model-registry'
  | 'prompt-management'
  | 'ai-evaluation'
  | 'provider-health'
  | 'security'
  | 'audit-logs'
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
