import React, { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { apiFetch } from '../api';
import { GroupedBarChart } from '../components/Charts';
import { Card, SelectField } from '../components/ui';

export const AIEvaluationPage: React.FC<{
  onNotify: (title: string, desc?: string, tone?: 'success' | 'info' | 'error') => void;
}> = ({ onNotify }) => {
  const [subTab, setSubTab] = useState<'new' | 'results' | 'comparisons' | 'reports'>('new');
  const [selectedModels, setSelectedModels] = useState<string[]>([
    'gpt-4o',
    'claude-3.5-sonnet',
    'gemini-1.5-pro',
  ]);
  const [task, setTask] = useState('Summarization');
  const [running, setRunning] = useState(false);
  const [evals, setEvals] = useState<any[]>([]);

  const load = () => {
    apiFetch('/v1/evaluations').then(setEvals).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const latest = evals[0] || {
    task: 'Summarization',
    results: [
      { model: 'GPT-4o', score: 94.2, latency: 1.2, cost: 0.002, accuracy: 94.2, latencyScore: 84 },
      { model: 'Claude 3.5 Sonnet', score: 92.8, latency: 1.4, cost: 0.003, accuracy: 92.8, latencyScore: 79 },
      { model: 'Gemini 1.5 Pro', score: 91.7, latency: 1.6, cost: 0.001, accuracy: 91.7, latencyScore: 75 },
    ],
  };

  const toggleModel = (id: string) => {
    setSelectedModels((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      await apiFetch('/v1/evaluations/run', {
        method: 'POST',
        body: JSON.stringify({ models: selectedModels, task }),
      });
      await load();
      onNotify('Evaluation complete', `${task} scored across ${selectedModels.length} models`, 'success');
    } catch (e: any) {
      onNotify('Evaluation failed', e.message, 'error');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Evaluation</h1>
          <p className="mt-1 text-sm text-slate-400">Evaluate and compare model performance</p>
        </div>
        <button
          onClick={handleRun}
          disabled={running}
          className="ios-btn-primary flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white"
        >
          <Play className="h-4 w-4 fill-current" />
          {running ? 'Running...' : 'Run Evaluation'}
        </button>
      </div>

      <div className="flex flex-wrap gap-6 border-b border-indigo-500/20 text-sm">
        {[
          ['new', 'New Evaluation'],
          ['results', 'Results'],
          ['comparisons', 'Comparisons'],
          ['reports', 'Reports'],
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

      {(subTab === 'new' || subTab === 'results') && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-3">
            <h2 className="mb-4 text-base font-semibold text-white">Evaluation Setup</h2>
            <div className="space-y-4">
              <div>
                <div className="mb-2 text-xs font-medium text-slate-300">Select Models</div>
                <div className="space-y-2">
                  {[
                    ['gpt-4o', 'GPT-4o'],
                    ['claude-3.5-sonnet', 'Claude 3.5 Sonnet'],
                    ['gemini-1.5-pro', 'Gemini 1.5 Pro'],
                  ].map(([id, label]) => (
                    <label key={id} className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-200">
                      <input
                        type="checkbox"
                        checked={selectedModels.includes(id)}
                        onChange={() => toggleModel(id)}
                        className="h-4 w-4 accent-violet-600"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              <SelectField
                label="Evaluation Task"
                value={task}
                options={['Summarization', 'Code Generation', 'Reasoning & QA', 'JSON Extraction']}
                onChange={setTask}
              />

              <button
                onClick={handleRun}
                disabled={running}
                className="ios-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold text-white"
              >
                {running ? 'Evaluating...' : 'Run Evaluation'}
              </button>
            </div>
          </Card>

          <Card className="lg:col-span-5">
            <h2 className="mb-4 text-base font-semibold text-white">Results</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-indigo-500/20 text-xs text-slate-400">
                    <th className="py-2 pr-3">Model</th>
                    <th className="py-2 pr-3">Score ↓</th>
                    <th className="py-2 pr-3">Latency ↓</th>
                    <th className="py-2">Cost ↓</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-indigo-500/10">
                  {latest.results.map((r: any) => (
                    <tr key={r.model}>
                      <td className="py-3 pr-3 font-semibold text-white">{r.model}</td>
                      <td className="py-3 pr-3 font-mono font-semibold text-emerald-400">{r.score}%</td>
                      <td className="py-3 pr-3 font-mono text-slate-200">{r.latency}s</td>
                      <td className="py-3 font-mono text-emerald-300">${r.cost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="lg:col-span-4">
            <h2 className="mb-4 text-base font-semibold text-white">Performance Chart</h2>
            <GroupedBarChart
              items={latest.results.map((r: any) => ({
                label: r.model.split(' ')[0],
                a: r.accuracy,
                b: r.latencyScore,
              }))}
              labelA="Accuracy"
              labelB="Latency"
            />
          </Card>
        </div>
      )}

      {(subTab === 'comparisons' || subTab === 'reports') && (
        <Card>
          <h3 className="mb-3 text-base font-semibold text-white">Saved Evaluation Runs</h3>
          <div className="space-y-3">
            {evals.map((ev, i) => (
              <div key={ev.id || i} className="rounded-xl border border-indigo-500/20 bg-[#0a0d23] p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold text-white">Task: {ev.task}</span>
                  <span className="text-xs text-slate-400">{ev.created_at}</span>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  {ev.results.map((r: any) => (
                    <span key={r.model} className="font-mono">
                      {r.model}: <strong className="text-emerald-400">{r.score}%</strong>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
