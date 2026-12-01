import React, { useEffect, useState } from 'react';
import { ChevronDown, Play, Sparkles, Zap } from 'lucide-react';
import { apiFetch } from '../api';
import { ProviderLogo } from '../components/Illustrations';
import { Badge, Card } from '../components/ui';

const TEMPLATES = [
  {
    label: 'Quantum Computing (Simple)',
    prompt: 'Explain quantum computing in simple terms.',
  },
  {
    label: 'Code Security Review',
    prompt: 'Review this Python authentication function for SQL injection, timing attacks, and cleaner error handling.',
  },
  {
    label: 'SQL Query Optimization',
    prompt: 'Optimize a slow PostgreSQL query joining 10M inference_logs rows with routing_policies.',
  },
  {
    label: 'Executive Architecture Summary',
    prompt: 'Summarize the cost and latency benefits of intelligent multi-model AI routing with Redis semantic caching.',
  },
];

export const PlaygroundPage: React.FC<{
  initialPrompt?: string;
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ initialPrompt, onNotify }) => {
  const [prompt, setPrompt] = useState(initialPrompt || 'Explain quantum computing in simple terms.');
  const [selectedModels, setSelectedModels] = useState<string[]>([
    'gpt-4o',
    'claude-3.5-sonnet',
    'gemini-1.5-pro',
  ]);
  const [tab, setTab] = useState<'results' | 'comparison'>('results');
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [strategyUsed, setStrategyUsed] = useState('Cost-Aware Routing');
  const [results, setResults] = useState<any[]>([
    {
      model_id: 'gpt-4o',
      model_name: 'GPT-4o',
      provider: 'OpenAI',
      latency_formatted: '892ms',
      latency_ms: 892,
      cost_formatted: '$0.0021',
      cost: 0.0021,
      tokens: 142,
      quality_score: 96.4,
      cache_hit: false,
      is_routed_primary: true,
      response:
        'Quantum computing uses the strange rules of quantum mechanics to process information in new ways. Instead of classical bits (0 or 1), qubits leverage superposition and entanglement to solve complex optimization and simulation tasks.',
    },
    {
      model_id: 'claude-3.5-sonnet',
      model_name: 'Claude 3.5 Sonnet',
      provider: 'Anthropic',
      latency_formatted: '1.1s',
      latency_ms: 1100,
      cost_formatted: '$0.0025',
      cost: 0.0025,
      tokens: 158,
      quality_score: 95.8,
      cache_hit: false,
      is_routed_primary: false,
      response:
        'Quantum computing is a new type of computing that uses quantum bits instead of traditional binary switches. By exploiting quantum interference, it explores vast solution spaces simultaneously.',
    },
    {
      model_id: 'gemini-1.5-pro',
      model_name: 'Gemini 1.5 Pro',
      provider: 'Google',
      latency_formatted: '764ms',
      latency_ms: 764,
      cost_formatted: '$0.0020',
      cost: 0.002,
      tokens: 136,
      quality_score: 94.9,
      cache_hit: false,
      is_routed_primary: false,
      response:
        'Quantum computing leverages quantum mechanics to solve problems more efficiently than classical machines—accelerating breakthroughs in cryptography, materials science, and logistics.',
    },
  ]);

  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  const modelOptions = [
    { id: 'gpt-4o', label: 'GPT-4o (OpenAI)' },
    { id: 'claude-3.5-sonnet', label: 'Claude 3.5 Sonnet' },
    { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro' },
  ];

  const toggleModel = (id: string) => {
    setSelectedModels((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleRun = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch('/v1/chat/completions', {
        method: 'POST',
        body: JSON.stringify({ prompt, models: selectedModels }),
      });
      setResults(res.results || []);
      setStrategyUsed(res.strategy_used || 'Cost-Aware Routing');
      onNotify('Inference completed', `Executed across ${res.results?.length || 0} model(s) via ${res.strategy_used}`, 'success');
    } catch (e: any) {
      onNotify('Request failed', e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Playground</h1>
          <p className="mt-1 text-sm text-slate-400">Test, compare and experiment with different models</p>
        </div>

        <div className="relative">
          <button
            onClick={() => setTemplatesOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-[#121636] px-4 py-2 text-sm font-medium text-slate-200 hover:border-violet-400"
          >
            Quick Templates <ChevronDown className="h-4 w-4" />
          </button>
          {templatesOpen && (
            <div className="ios-card absolute right-0 z-30 mt-2 w-64 rounded-xl p-1.5 shadow-2xl">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  onClick={() => {
                    setPrompt(t.prompt);
                    setTemplatesOpen(false);
                  }}
                  className="w-full rounded-lg px-3 py-2 text-left text-xs text-slate-200 hover:bg-violet-500/20"
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Prompt + Model Selector */}
        <Card className="flex flex-col justify-between lg:col-span-5">
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-white">Your Prompt</label>
              <div className="relative">
                <textarea
                  rows={6}
                  maxLength={2000}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Enter your prompt to test across AI models..."
                  className="w-full resize-none rounded-xl border border-indigo-500/25 bg-[#090c22] p-3.5 pb-7 text-sm text-slate-100 placeholder-slate-500 focus:border-violet-500 focus:outline-none"
                />
                <span className="absolute right-3 bottom-2.5 font-mono text-[11px] text-slate-400">
                  {prompt.length}/2000
                </span>
              </div>
            </div>

            <div>
              <div className="mb-2.5 text-sm font-semibold text-white">Select Models</div>
              <div className="space-y-2.5">
                {modelOptions.map((m) => {
                  const checked = selectedModels.includes(m.id);
                  return (
                    <label
                      key={m.id}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-indigo-500/15 bg-[#0b0e26] px-3.5 py-2.5 transition hover:border-violet-500/40"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleModel(m.id)}
                        className="h-4 w-4 rounded border-indigo-500/40 accent-violet-600"
                      />
                      <span className="text-sm text-slate-200">{m.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            onClick={handleRun}
            disabled={loading}
            className="ios-btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            <Play className="h-4 w-4 fill-current" />
            {loading ? 'Routing & Generating...' : 'Run Request'}
          </button>
        </Card>

        {/* Right: Results / Comparison */}
        <Card className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-indigo-500/20 pb-3">
            <div className="flex items-center gap-6">
              <button
                onClick={() => setTab('results')}
                className={`border-b-2 pb-2 text-sm font-semibold transition ${
                  tab === 'results'
                    ? 'border-violet-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Results
              </button>
              <button
                onClick={() => setTab('comparison')}
                className={`border-b-2 pb-2 text-sm font-semibold transition ${
                  tab === 'comparison'
                    ? 'border-violet-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Comparison
              </button>
            </div>
            <Badge tone="violet">
              <Sparkles className="h-3 w-3" /> {strategyUsed}
            </Badge>
          </div>

          {tab === 'results' ? (
            <div className="space-y-3.5">
              {results.map((r) => (
                <div
                  key={r.model_id}
                  className="rounded-xl border border-indigo-500/20 bg-[#0a0d24] p-4 transition hover:border-violet-500/40"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <ProviderLogo provider={r.provider || r.model_name} className="h-7 w-7" />
                      <span className="font-semibold text-white">{r.model_name}</span>
                      <span className="font-mono text-xs text-slate-400">
                        ({r.latency_formatted} • {r.cost_formatted})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {r.cache_hit && (
                        <Badge tone="emerald">
                          <Zap className="h-3 w-3" /> Cache HIT
                        </Badge>
                      )}
                      {r.is_routed_primary && <Badge tone="sky">Routed Primary</Badge>}
                    </div>
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-300">{r.response}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                    <th className="py-2.5 pr-4">Model</th>
                    <th className="py-2.5 pr-4">Latency</th>
                    <th className="py-2.5 pr-4">Cost</th>
                    <th className="py-2.5 pr-4">Tokens</th>
                    <th className="py-2.5">Quality</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-500/10">
                  {results.map((r) => (
                    <tr key={r.model_id} className="text-slate-200">
                      <td className="py-3 pr-4 font-semibold text-white">{r.model_name}</td>
                      <td className="py-3 pr-4 font-mono text-sky-300">{r.latency_formatted}</td>
                      <td className="py-3 pr-4 font-mono text-emerald-300">{r.cost_formatted}</td>
                      <td className="py-3 pr-4 font-mono">{r.tokens || 140}</td>
                      <td className="py-3 font-mono font-semibold text-violet-300">{r.quality_score || 95.2}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
