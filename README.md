# InferenceOS

Intelligent AI Inference Routing, Reliability & Optimization Platform — built with **React + TypeScript + Tailwind CSS** and **FastAPI + SQLite**.

## Quick Start

### 1. Start the Backend (FastAPI)
```powershell
backend\.venv\Scripts\uvicorn backend.app.main:app --reload --port 8000
```

### 2. Start the Frontend (Vite + React)
```powershell
npm --prefix frontend run dev
```

Open `http://localhost:5173` in your browser.

## Implemented Pages & Modules
- **Dashboard (Overview)** — KPI metrics, 24h request trends, provider health bars
- **AI Playground** — Quick Templates, multi-model inference (`GPT-4o`, `Claude 3.5 Sonnet`, `Gemini 1.5 Pro`), Results & Comparison table
- **Model Routing** — Policies, priority ordering, conditions, dry-run Test Policy, Providers, Fallbacks, Rules
- **Analytics** — Time-range toggles (`1h`, `24h`, `7d`, `30d`), Latency & Cost trends, Key Insights, Provider Usage donut, Cache gauge
- **Benchmarking & Evaluation** — Concurrent load runner, Throughput vs Latency chart, Evaluations & Reports
- **Observability** — Live metrics, distributed trace spans, and live telemetry logs
- **Model Registry** — Provider filtering, model toggles, Register Model modal, model details
- **Prompt Management** — Scoped tabs, category counts, search, create/edit prompts, 1-click Run in Playground
- **AI Evaluation** — Model & task evaluation runner, results table, grouped performance chart
- **Provider Health** — Live status cards, sparklines, latency/uptime comparison
- **Security Center & Agent Governance** — Security KPIs, activity chart, Agent Registry (Shadow AI detection & approval), Policy Engine packs (EU AI Act, NIST RMF, ISO 42001, SOC 2), Runtime Enforcement trace, Compliance exports
- **Audit Logs** — Event/User/Resource filters, JSON trace inspector, CSV export
- **Settings** — General, Providers, API Keys, Team & Access Management, Billing & Usage, Cache Management, Rate Limit Configuration, Notifications, Integrations, Advanced
- **Docs & Support** — Documentation, Interactive API Reference (`/health`, `/v1/chat/completions`, `/v1/analytics`, `/v1/benchmark/run`, `/v1/providers`), About InferenceOS + Built for Teams grid, Real Functionality Flow, Help & Support
