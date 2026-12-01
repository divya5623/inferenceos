import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "inferenceos.db")


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        c = conn.cursor()

        c.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            instance_name TEXT NOT NULL,
            environment TEXT NOT NULL,
            default_routing_policy TEXT NOT NULL,
            default_routing_strategy TEXT NOT NULL,
            request_timeout INTEGER NOT NULL,
            max_retries INTEGER NOT NULL,
            rate_limit_rpm INTEGER NOT NULL,
            cache_enabled INTEGER NOT NULL,
            cache_ttl TEXT NOT NULL,
            cache_max_memory TEXT NOT NULL,
            cache_eviction TEXT NOT NULL,
            global_rpm INTEGER NOT NULL,
            global_rph INTEGER NOT NULL,
            global_concurrent INTEGER NOT NULL,
            notifications_json TEXT NOT NULL,
            integrations_json TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS providers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            models_summary TEXT NOT NULL,
            enabled INTEGER NOT NULL,
            uptime REAL NOT NULL,
            latency_ms INTEGER NOT NULL,
            usage_pct REAL NOT NULL,
            status TEXT NOT NULL,
            api_key_masked TEXT NOT NULL,
            api_key_raw TEXT NOT NULL,
            sparkline_json TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS models (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            provider TEXT NOT NULL,
            badges_json TEXT NOT NULL,
            context_window TEXT NOT NULL,
            cost_per_1k REAL NOT NULL,
            avg_latency_ms INTEGER NOT NULL,
            enabled INTEGER NOT NULL,
            description TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS routing_policies (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            strategy TEXT NOT NULL,
            conditions_json TEXT NOT NULL,
            priority_order_json TEXT NOT NULL,
            enabled INTEGER NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS prompts (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            content TEXT NOT NULL,
            category TEXT NOT NULL,
            scope TEXT NOT NULL,
            uses INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS api_keys (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            masked_key TEXT NOT NULL,
            full_key TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL,
            expires_at TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS team_members (
            id TEXT PRIMARY KEY,
            initials TEXT NOT NULL,
            name TEXT NOT NULL,
            role TEXT NOT NULL,
            email TEXT NOT NULL,
            joined TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS team_invitations (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL,
            role TEXT NOT NULL,
            invited_ago TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS rate_limit_rules (
            id TEXT PRIMARY KEY,
            endpoint TEXT NOT NULL,
            limit_str TEXT NOT NULL,
            window TEXT NOT NULL,
            action TEXT NOT NULL,
            enabled INTEGER NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            time_str TEXT NOT NULL,
            event TEXT NOT NULL,
            user TEXT NOT NULL,
            resource TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            status TEXT NOT NULL,
            trace_json TEXT
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS observability_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            level TEXT NOT NULL,
            time_str TEXT NOT NULL,
            message TEXT NOT NULL,
            trace_id TEXT NOT NULL,
            latency_ms INTEGER NOT NULL,
            cost REAL NOT NULL,
            model TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS cache_activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            method TEXT NOT NULL,
            endpoint TEXT NOT NULL,
            result TEXT NOT NULL,
            latency_ms INTEGER NOT NULL,
            time_ago TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS agent_registry (
            id TEXT PRIMARY KEY,
            agent_name TEXT NOT NULL,
            owner TEXT NOT NULL,
            risk_tier TEXT NOT NULL,
            approved_by TEXT NOT NULL,
            shadow_ai INTEGER NOT NULL DEFAULT 0
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS benchmarks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            test_type TEXT NOT NULL,
            users INTEGER NOT NULL,
            duration TEXT NOT NULL,
            throughput INTEGER NOT NULL,
            avg_latency INTEGER NOT NULL,
            error_rate REAL NOT NULL,
            cache_hit_rate REAL NOT NULL,
            series_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS evaluations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            task TEXT NOT NULL,
            results_json TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS inference_metrics (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            total_requests INTEGER NOT NULL,
            avg_latency_ms INTEGER NOT NULL,
            estimated_cost REAL NOT NULL,
            success_rate REAL NOT NULL,
            cache_hits INTEGER NOT NULL,
            cache_misses INTEGER NOT NULL,
            tokens_used INTEGER NOT NULL,
            cost_savings REAL NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS workflows (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL,
            auto_retry INTEGER NOT NULL,
            fallback_enabled INTEGER NOT NULL,
            cache_results INTEGER NOT NULL,
            last_run TEXT NOT NULL,
            success_rate REAL NOT NULL,
            category TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS request_traces (
            request_id TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            latency_ms INTEGER NOT NULL,
            latency_label TEXT NOT NULL,
            model TEXT NOT NULL,
            time_str TEXT NOT NULL,
            steps_json TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS intelligent_rules (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL,
            conditions_json TEXT NOT NULL,
            prefer_models TEXT NOT NULL,
            fallback_model TEXT NOT NULL,
            insight TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS semantic_cache_config (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            enabled INTEGER NOT NULL,
            auto_invalidation INTEGER NOT NULL,
            ttl_hours INTEGER NOT NULL,
            hit_rate REAL NOT NULL,
            entries_label TEXT NOT NULL,
            avg_lookup_ms REAL NOT NULL,
            used_gb INTEGER NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS cost_optimization_config (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            use_cheaper_models INTEGER NOT NULL,
            enable_intelligent_caching INTEGER NOT NULL,
            optimize_routing_rules INTEGER NOT NULL,
            set_usage_limits INTEGER NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS command_approvals (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            status TEXT NOT NULL,
            reviewer TEXT NOT NULL
        )
        """)

        c.execute("""
        CREATE TABLE IF NOT EXISTS system_backups (
            id TEXT PRIMARY KEY,
            label TEXT NOT NULL,
            size_mb INTEGER NOT NULL,
            created_at TEXT NOT NULL
        )
        """)

        seed_if_empty(conn)


def seed_if_empty(conn: sqlite3.Connection, force: bool = False):
    c = conn.cursor()
    if force:
        for tbl in [
            "settings", "providers", "models", "routing_policies", "prompts",
            "api_keys", "team_members", "team_invitations", "rate_limit_rules",
            "audit_logs", "observability_logs", "cache_activity", "agent_registry",
            "benchmarks", "evaluations", "inference_metrics"
        ]:
            c.execute(f"DELETE FROM {tbl}")

    if c.execute("SELECT COUNT(*) FROM settings").fetchone()[0] == 0:
        c.execute("""
        INSERT INTO settings VALUES (
            1, 'My InferenceOS', 'Production', 'Balanced', 'Cost Optimized',
            30, 3, 1000, 1, '1 hour', '512 MB', 'allkeys-lru',
            600, 10000, 200, ?, ?
        )
        """, (
            json.dumps({
                "email_alerts": True,
                "slack_webhook": True,
                "latency_threshold_ms": 800,
                "cost_budget_alert": 1000,
                "security_alerts": True
            }),
            json.dumps({
                "prometheus": True,
                "datadog": False,
                "opentelemetry": True,
                "redis_cluster": True,
                "pagerduty": False
            })
        ))

    if c.execute("SELECT COUNT(*) FROM inference_metrics").fetchone()[0] == 0:
        c.execute("""
        INSERT INTO inference_metrics VALUES (
            1, 248500, 342, 892.40, 99.2, 892000, 131000, 1200000, 12.40
        )
        """)

    if c.execute("SELECT COUNT(*) FROM providers").fetchone()[0] == 0:
        providers = [
            ("openai", "OpenAI", "GPT-4o, GPT-4o-mini", 1, 99.8, 42, 42.5, "Online", "sk-proj-••••••••V7f2", "", json.dumps([38, 41, 44, 39, 43, 45, 42, 40, 41, 42])),
            ("anthropic", "Anthropic", "Claude 3.5 Sonnet", 1, 99.6, 48, 38.7, "Online", "sk-ant-••••••••k9P1", "", json.dumps([46, 49, 47, 51, 48, 46, 49, 47, 48, 48])),
            ("google", "Google", "Gemini 1.5 Pro", 1, 99.7, 55, 18.8, "Online", "AIzaSy••••••••m3Q8", "", json.dumps([52, 54, 58, 53, 56, 54, 57, 55, 54, 55])),
            ("mistral", "Mistral", "Mistral Large", 0, 99.5, 47, 0.0, "Online", "mis-••••••••x2L9", "", json.dumps([45, 48, 46, 49, 47, 46, 48, 47, 46, 47])),
        ]
        c.executemany("INSERT INTO providers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", providers)

    if c.execute("SELECT COUNT(*) FROM models").fetchone()[0] == 0:
        models = [
            ("gpt-4o", "GPT-4o", "OpenAI", json.dumps(["Best Quality", "Multimodal"]), "128K context", 0.002, 892, 1, "Flagship multimodal model optimized for reasoning, coding, and general intelligence."),
            ("claude-3.5-sonnet", "Claude 3.5 Sonnet", "Anthropic", json.dumps(["Balanced", "High Context"]), "200K context", 0.003, 1100, 1, "High-precision enterprise model with superior code generation and nuance."),
            ("gemini-1.5-pro", "Gemini 1.5 Pro", "Google", json.dumps(["Large Context", "Multimodal"]), "2M context", 0.001, 764, 1, "Ultra-long context multimodal model ideal for document analysis and low-cost speed."),
            ("mistral-large", "Mistral Large", "Mistral", json.dumps(["Fast", "Efficient"]), "128K context", 0.001, 680, 1, "European flagship model tuned for structured JSON, RAG, and fast throughput."),
        ]
        c.executemany("INSERT INTO models VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", models)

    if c.execute("SELECT COUNT(*) FROM routing_policies").fetchone()[0] == 0:
        policies = [
            ("cost-optimized", "Cost Optimized", "Save costs for simple tasks", "Cost-Aware Routing", json.dumps(["Simple Task", "Low Budget"]), json.dumps(["GPT-4o (Low Cost)", "Claude 3.5 Sonnet", "Gemini 1.5 Pro"]), 1),
            ("performance-first", "Performance First", "Choose fastest model", "Latency-Aware Routing", json.dumps(["Low Latency < 800ms", "Real-time Stream"]), json.dumps(["Gemini 1.5 Pro", "GPT-4o (Low Cost)", "Mistral Large"]), 0),
            ("balanced-default", "Balanced (Default)", "Best balance of cost & quality", "Weighted Balanced Routing", json.dumps(["General Inference", "Auto Fallback"]), json.dumps(["GPT-4o (Low Cost)", "Claude 3.5 Sonnet", "Gemini 1.5 Pro"]), 1),
        ]
        c.executemany("INSERT INTO routing_policies VALUES (?, ?, ?, ?, ?, ?, ?)", policies)

    if c.execute("SELECT COUNT(*) FROM prompts").fetchone()[0] == 0:
        prompts = [
            ("p1", "Code Reviewer", "Review code for improvements", "Review the following code for security vulnerabilities, time complexity, and clean architecture improvements:\n\n{{code}}", "General", "My Prompts", 842, "2025-11-12"),
            ("p2", "Data Analyst", "Analyze datasets and find insights", "Analyze this dataset summary and extract the top 5 actionable anomalies and growth trends:\n\n{{data}}", "General", "My Prompts", 621, "2025-11-14"),
            ("p3", "Study Assistant", "Explain concepts simply", "Explain quantum computing in simple terms using everyday analogies.", "General", "My Prompts", 413, "2025-11-16"),
            ("p4", "Business Plan", "Create business plans", "Draft an executive go-to-market business plan including pricing tiers, TAM/SAM/SOM, and risk mitigation for:\n\n{{idea}}", "General", "My Prompts", 298, "2025-11-18"),
            ("p5", "Technical Writer", "Write technical documentation", "Write clear API reference documentation with curl examples, request schemas, and error codes for:\n\n{{endpoint}}", "General", "My Prompts", 267, "2025-11-20"),
            ("p6", "SQL Query Optimizer", "Optimize slow PostgreSQL queries", "Rewrite this SQL query to eliminate full table scans and suggest composite indexes:\n\n{{sql}}", "Code", "Templates", 514, "2025-11-21"),
            ("p7", "Incident Postmortem", "Summarize outage root cause", "Generate a blameless SRE postmortem report from these timeline logs:\n\n{{logs}}", "Analysis", "Shared", 389, "2025-11-23"),
            ("p8", "Executive Summary", "Condense long reports into 5 bullets", "Summarize the following document into 5 crisp executive bullet points with key metrics:\n\n{{text}}", "Summarization", "Public", 710, "2025-11-24"),
            ("p9", "Product Launch Copy", "Generate release announcement blog", "Write a compelling launch announcement for developers introducing:\n\n{{feature}}", "Creative", "Shared", 230, "2025-11-25"),
            ("p10", "Compliance Policy Check", "Validate prompt against EU AI Act", "Evaluate whether this agent workflow violates EU AI Act Art.10 or PII rules:\n\n{{workflow}}", "Custom", "My Prompts", 145, "2025-11-27"),
        ]
        c.executemany("INSERT INTO prompts VALUES (?, ?, ?, ?, ?, ?, ?, ?)", prompts)

    if c.execute("SELECT COUNT(*) FROM api_keys").fetchone()[0] == 0:
        keys = [
            ("key-prod", "Production Key", "Used for live applications", "sk-••••••••••••••V7f2", "sk-inf-prod-98a4c2e1f03b77d2V7f2", "Active", "2025-09-01", "2026-09-01"),
            ("key-dev", "Development Key", "For testing and development", "sk-••••••••••••••k9P1", "sk-inf-dev-44b19e7c82a015e9k9P1", "Active", "2025-10-12", "2026-10-12"),
            ("key-exp", "Expired Key", "Old key - expired on Nov 1, 2025", "sk-••••••••••••••x4R9", "sk-inf-old-11c08d3f90b241a8x4R9", "Expired", "2024-11-01", "2025-11-01"),
        ]
        c.executemany("INSERT INTO api_keys VALUES (?, ?, ?, ?, ?, ?, ?, ?)", keys)

    if c.execute("SELECT COUNT(*) FROM team_members").fetchone()[0] == 0:
        members = [
            ("tm1", "DS", "Divya Shettar", "Owner", "divyashettar256@gmail.com", "Joined: Jan 2025"),
            ("tm2", "GK", "Gowtham", "Admin", "gowtham@yenepoya.ac.in", "Joined: Feb 2025"),
            ("tm3", "DK", "Deekisth", "Developer", "deekisth@yenepoya.ac.in", "Joined: Feb 2025"),
        ]
        c.executemany("INSERT INTO team_members VALUES (?, ?, ?, ?, ?, ?)", members)

    if c.execute("SELECT COUNT(*) FROM team_invitations").fetchone()[0] == 0:
        c.execute("INSERT INTO team_invitations VALUES (?, ?, ?, ?)", ("inv1", "sneha@yenepoya.ac.in", "Developer", "Invited 2 days ago"))

    if c.execute("SELECT COUNT(*) FROM rate_limit_rules").fetchone()[0] == 0:
        rules = [
            ("rl1", "/api/playground", "100/min", "1 min", "Throttle", 1),
            ("rl2", "/api/benchmark", "50/min", "1 min", "Block", 1),
            ("rl3", "/api/admin", "200/min", "1 min", "Allow", 1),
        ]
        c.executemany("INSERT INTO rate_limit_rules VALUES (?, ?, ?, ?, ?, ?)", rules)

    if c.execute("SELECT COUNT(*) FROM audit_logs").fetchone()[0] == 0:
        sample_trace = json.dumps({
            "timestamp": "2023-01-07 13:58:33",
            "user": "openai",
            "eventtype": "tool_call_blocked",
            "policy_reference": "tool_call_blocked",
            "traceId": "1333657353-4857-a564-18099907258"
        }, indent=2)
        logs = [
            ("Nov 30, 2025, 14:32", "Login", "divya.shettar", "/auth/login", "103.112.45.67", "Success", sample_trace),
            ("Nov 30, 2025, 14:28", "Update Policy", "admin", "/routing/policy", "49.205.12.78", "Success", sample_trace),
            ("Nov 30, 2025, 14:25", "Delete API Key", "divya.shettar", "/keys", "103.112.45.67", "Success", sample_trace),
            ("Nov 30, 2025, 14:20", "Failed Login", "unknown", "/auth/login", "182.76.98.21", "Failed", sample_trace),
            ("Nov 30, 2025, 14:18", "Update Settings", "admin", "/settings", "49.205.12.78", "Success", sample_trace),
            ("Nov 30, 2025, 14:15", "Run Benchmark", "divya.shettar", "/benchmark", "103.112.45.67", "Success", sample_trace),
        ]
        c.executemany("INSERT INTO audit_logs (time_str, event, user, resource, ip_address, status, trace_json) VALUES (?, ?, ?, ?, ?, ?, ?)", logs)

    if c.execute("SELECT COUNT(*) FROM observability_logs").fetchone()[0] == 0:
        obs = [
            ("INFO", "14:32:10", "Request completed successfully", "tr-9841a", 342, 0.0021, "GPT-4o"),
            ("INFO", "14:32:09", "Routed to GPT-4o (cost: $0.0021)", "tr-9840b", 318, 0.0021, "GPT-4o"),
            ("WARN", "14:31:48", "Provider timeout, using fallback", "tr-9839c", 764, 0.0020, "Gemini 1.5 Pro"),
        ]
        c.executemany("INSERT INTO observability_logs (level, time_str, message, trace_id, latency_ms, cost, model) VALUES (?, ?, ?, ?, ?, ?, ?)", obs)

    if c.execute("SELECT COUNT(*) FROM cache_activity").fetchone()[0] == 0:
        acts = [
            ("GET", "/api/models", "HIT", 2, "2 min ago"),
            ("GET", "/api/analytics", "HIT", 3, "3 min ago"),
            ("SET", "/api/routing", "OK", 5, "5 min ago"),
        ]
        c.executemany("INSERT INTO cache_activity (method, endpoint, result, latency_ms, time_ago) VALUES (?, ?, ?, ?, ?)", acts)

    if c.execute("SELECT COUNT(*) FROM agent_registry").fetchone()[0] == 0:
        agents = [
            ("ag1", "chat-policy-prod", "J. Lee", "HIGH", "S. Kim", 0),
            ("ag2", "order-router", "M. Patel", "LIMITED", "J. Lee", 0),
            ("ag3", "rag-knowledge", "R. Chen", "MINIMAL", "S. Kim", 0),
            ("ag4", "agent-finetune", "A. Singh", "HIGH-PENDING", "in review", 1),
        ]
        c.executemany("INSERT INTO agent_registry VALUES (?, ?, ?, ?, ?, ?)", agents)

    if c.execute("SELECT COUNT(*) FROM benchmarks").fetchone()[0] == 0:
        series = [
            {"time": "0m", "throughput": 540, "latency": 290},
            {"time": "1m", "throughput": 680, "latency": 325},
            {"time": "2m", "throughput": 790, "latency": 360},
            {"time": "3m", "throughput": 860, "latency": 410},
            {"time": "4m", "throughput": 830, "latency": 395},
            {"time": "5m", "throughput": 842, "latency": 387},
        ]
        c.execute(
            "INSERT INTO benchmarks (test_type, users, duration, throughput, avg_latency, error_rate, cache_hit_rate, series_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            ("Concurrent Load", 1000, "5 min", 842, 387, 0.12, 89.7, json.dumps(series), "2025-11-30 14:15")
        )

    if c.execute("SELECT COUNT(*) FROM evaluations").fetchone()[0] == 0:
        results = [
            {"model": "GPT-4o", "score": 94.2, "latency": 1.2, "cost": 0.002, "accuracy": 94.2, "latencyScore": 84},
            {"model": "Claude 3.5 Sonnet", "score": 92.8, "latency": 1.4, "cost": 0.003, "accuracy": 92.8, "latencyScore": 79},
            {"model": "Gemini 1.5 Pro", "score": 91.7, "latency": 1.6, "cost": 0.001, "accuracy": 91.7, "latencyScore": 75},
        ]
        c.execute(
            "INSERT INTO evaluations (task, results_json, created_at) VALUES (?, ?, ?)",
            ("Summarization", json.dumps(results), "2025-11-30 14:10")
        )

    if c.execute("SELECT COUNT(*) FROM workflows").fetchone()[0] == 0:
        wfs = [
            ("wf1", "Summarization Pipeline", "Intelligent summarization using the best model for content type.", "Active", 1, 1, 1, "2 min ago", 99.2, "My Workflows"),
            ("wf2", "Multi-Model Compare", "Fan out prompts simultaneously across GPT-4o, Claude 3.5, and Gemini 1.5.", "Active", 1, 1, 0, "14 min ago", 98.7, "My Workflows"),
            ("wf3", "Fallback Handler", "Automatic circuit-breaker routing when primary provider latency spikes.", "Active", 1, 1, 1, "28 min ago", 99.6, "My Workflows"),
            ("wf4", "Cost Optimized Flow", "Route low-complexity queries to cost-efficient models with semantic cache.", "Active", 1, 0, 1, "1 hr ago", 99.1, "Templates"),
        ]
        c.executemany("INSERT INTO workflows VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", wfs)

    if c.execute("SELECT COUNT(*) FROM request_traces").fetchone()[0] == 0:
        def _steps(req_model: str, hit: bool):
            return json.dumps([
                {"step": "Request Received", "time": "11:42:16.234", "tone": "sky"},
                {"step": "Auth Validated", "time": "11:42:16.287", "tone": "sky"},
                {"step": f"Cache Lookup {'(HIT)' if hit else '(MISS)'}", "time": "11:42:16.320", "tone": "emerald" if hit else "amber"},
                {"step": f"Model Routing → {req_model}", "time": "11:42:16.342", "tone": "violet"},
                {"step": "Response Sent", "time": "11:42:17.090", "tone": "emerald"},
            ])
        traces = [
            ("req_78492f", "Success", 856, "856ms", "GPT-4o", "11:42:17", _steps("GPT-4o", True)),
            ("req_78492e", "Success", 1200, "1.2s", "Claude 3.5", "11:41:59", _steps("Claude 3.5", False)),
            ("req_78492d", "Failed", 3500, "3.5s", "Gemini 1.5", "11:41:32", _steps("Gemini 1.5", False)),
            ("req_78492c", "Success", 723, "723ms", "GPT-4o", "11:40:21", _steps("GPT-4o", True)),
            ("req_78492b", "Success", 678, "678ms", "Claude 3.5", "11:39:53", _steps("Claude 3.5", True)),
        ]
        c.executemany("INSERT INTO request_traces VALUES (?, ?, ?, ?, ?, ?, ?)", traces)

    if c.execute("SELECT COUNT(*) FROM intelligent_rules").fetchone()[0] == 0:
        rules = [
            ("ir1", "Cost-Optimized", "Active", "Route requests to the most cost-effective model while maintaining quality.", "Active", json.dumps(["cost_sensitive", "simple_task", "low_latency_ok"]), "GPT-3.5, Claude Haiku", "Gemini Flash", "This policy can reduce costs by ~35% for simple queries."),
            ("ir2", "Latency-Optimized", "Active", "Select lowest TTFT endpoint across regional inference clusters.", "Active", json.dumps(["realtime_stream", "ttft_lt_400ms"]), "Gemini 1.5 Pro, GPT-4o-mini", "Mistral Large", "Cuts P95 response time by 28% during peak traffic."),
            ("ir3", "Balanced", "Active", "Weighted trade-off between accuracy benchmark score and token cost.", "Active", json.dumps(["general_chat", "auto_fallback"]), "GPT-4o, Claude 3.5 Sonnet", "Gemini 1.5 Pro", "Maintains 95%+ evaluation score at 22% lower cost."),
            ("ir4", "Task-Based", "Active", "Inspect prompt intent and dispatch code, SQL, and summarization to specialists.", "Active", json.dumps(["code_generation", "rag_synthesis"]), "Claude 3.5 Sonnet, GPT-4o", "Mistral Large", "Improves code accuracy by +6.4% vs single-model routing."),
        ]
        c.executemany("INSERT INTO intelligent_rules VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", rules)

    if c.execute("SELECT COUNT(*) FROM semantic_cache_config").fetchone()[0] == 0:
        c.execute("INSERT INTO semantic_cache_config VALUES (1, 1, 1, 24, 92.5, '2.4M', 8.3, 342)")

    if c.execute("SELECT COUNT(*) FROM cost_optimization_config").fetchone()[0] == 0:
        c.execute("INSERT INTO cost_optimization_config VALUES (1, 1, 1, 1, 1)")

    if c.execute("SELECT COUNT(*) FROM command_approvals").fetchone()[0] == 0:
        approvals = [
            ("ap1", "Contract Review", "Vendor Agreement · $120,000", "Needs review", "SC"),
            ("ap2", "Invoice Agent", "INV-8732 · $8,430.50", "Approved", "JL"),
            ("ap3", "Support Copilot", "Policy Update · v2.4", "Escalated", "AS"),
        ]
        c.executemany("INSERT INTO command_approvals VALUES (?, ?, ?, ?, ?)", approvals)

    if c.execute("SELECT COUNT(*) FROM system_backups").fetchone()[0] == 0:
        c.execute("INSERT INTO system_backups VALUES (?, ?, ?, ?)", ("bk1", "inferenceos-prod-snapshot-01", 142, "2025-11-30 03:00"))
