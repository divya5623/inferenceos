import json
import random
import secrets
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .db import get_db, init_db, seed_if_empty
from .engine import (
    CACHE,
    format_latency,
    generate_smart_response,
    now_audit_time,
    now_hms,
    parse_ttl_seconds,
    select_routed_model,
    try_live_provider,
)
from .schemas import (
    AgentApprovalUpdate,
    ApiKeyCreate,
    BenchmarkRequest,
    CacheSettingsUpdate,
    ChatCompletionRequest,
    CommandApprovalUpdate,
    CostStrategyUpdate,
    EvaluationRequest,
    GlobalRateLimitsUpdate,
    IntelligentRuleCreate,
    ModelCreate,
    ModelUpdate,
    PromptCreate,
    PromptUpdate,
    ProviderCreate,
    ProviderUpdate,
    RateLimitRuleCreate,
    RateLimitRuleUpdate,
    RoutingPolicyCreate,
    RoutingPolicyUpdate,
    SemanticCacheUpdate,
    SettingsUpdate,
    SupportTicketCreate,
    TeamInviteRequest,
    TeamRoleUpdate,
    WorkflowCreate,
    WorkflowUpdate,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="InferenceOS API",
    description="Intelligent AI Inference Routing, Reliability and Optimization Platform",
    version="1.4.2",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _log_audit(conn, event: str, user: str, resource: str, status: str = "Success", ip: str = "103.112.45.67"):
    trace = json.dumps({
        "timestamp": now_audit_time(),
        "user": user,
        "eventtype": event.lower().replace(" ", "_"),
        "policy_reference": resource,
        "traceId": str(uuid.uuid4()),
    }, indent=2)
    conn.execute(
        "INSERT INTO audit_logs (time_str, event, user, resource, ip_address, status, trace_json) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (now_audit_time(), event, user, resource, ip, status, trace),
    )


def _log_obs(conn, level: str, message: str, latency_ms: int, cost: float, model: str):
    conn.execute(
        "INSERT INTO observability_logs (level, time_str, message, trace_id, latency_ms, cost, model) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (level, now_hms(), message, f"tr-{uuid.uuid4().hex[:6]}", latency_ms, cost, model),
    )


# ─── Health ───────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "system": "All systems operational",
        "version": "1.4.2",
        "timestamp": now_hms(),
    }


# ─── Dashboard & Analytics ────────────────────────────────────────────────────
@app.get("/v1/dashboard")
def get_dashboard():
    with get_db() as conn:
        m = dict(conn.execute("SELECT * FROM inference_metrics WHERE id = 1").fetchone())
        providers = [dict(r) for r in conn.execute("SELECT id, name, uptime, latency_ms, status, enabled FROM providers").fetchall()]
        trends = [
            {"time": "12AM", "total": 42000, "successful": 41600},
            {"time": "4AM", "total": 56000, "successful": 55400},
            {"time": "8AM", "total": 91000, "successful": 90200},
            {"time": "12PM", "total": 124000, "successful": 123000},
            {"time": "4PM", "total": 115000, "successful": 114100},
            {"time": "8PM", "total": 132000, "successful": 131000},
        ]
        return {
            "kpis": {
                "total_requests": m["total_requests"],
                "total_requests_delta": "12.9%",
                "avg_latency_ms": m["avg_latency_ms"],
                "avg_latency_delta": "8.3%",
                "estimated_cost": round(m["estimated_cost"], 2),
                "estimated_cost_delta": "15.7%",
                "success_rate": round(m["success_rate"], 1),
                "success_rate_delta": "0.1%",
            },
            "request_trends": trends,
            "provider_health": providers[:3],
        }


@app.get("/v1/analytics")
def get_analytics(range: str = Query("24h")):
    with get_db() as conn:
        m = dict(conn.execute("SELECT * FROM inference_metrics WHERE id = 1").fetchone())
        providers = [dict(r) for r in conn.execute("SELECT name, usage_pct FROM providers WHERE usage_pct > 0").fetchall()]

        if range == "1h":
            labels = ["10m", "20m", "30m", "40m", "50m", "60m"]
            lat_vals = [310, 325, 298, 340, 315, 305]
            cost_vals = [14, 18, 16, 22, 19, 21]
        elif range == "7d":
            labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
            lat_vals = [390, 375, 360, 355, 342, 330, 342]
            cost_vals = [62, 74, 68, 81, 79, 58, 72]
        elif range == "30d":
            labels = ["W1", "W2", "W3", "W4"]
            lat_vals = [410, 382, 358, 342]
            cost_vals = [245, 230, 212, 205]
        else:
            labels = ["12AM", "3AM", "6AM", "9AM", "12PM", "3PM", "6PM", "9PM"]
            lat_vals = [260, 290, 345, 310, 380, 335, 395, 342]
            cost_vals = [42, 48, 55, 52, 68, 61, 79, 64]

        total_cache = max(1, m["cache_hits"] + m["cache_misses"])
        hit_rate = round((m["cache_hits"] / total_cache) * 100, 1)

        return {
            "range": range,
            "latency_trend": [{"label": l, "latency": v} for l, v in zip(labels, lat_vals)],
            "cost_trend": [{"label": l, "cost": v} for l, v in zip(labels, cost_vals)],
            "provider_usage": providers,
            "cache_performance": {
                "hit_rate": hit_rate,
                "hit_delta": "2.1%",
                "efficiency_delta": "2.1%",
            },
            "key_insights": [
                {"title": "Cost reduced by 18.7% compared to last week", "tone": "emerald"},
                {"title": "Latency improved by 23.4%", "tone": "cyan"},
                {"title": f"Cache hit rate is {hit_rate}%", "tone": "violet"},
            ],
        }


# ─── Playground / Inference Gateway ───────────────────────────────────────────
@app.post("/v1/chat/completions")
async def chat_completions(req: ChatCompletionRequest):
    with get_db() as conn:
        settings_row = dict(conn.execute("SELECT * FROM settings WHERE id = 1").fetchone())
        ttl_sec = parse_ttl_seconds(settings_row["cache_ttl"])
        cache_enabled = bool(settings_row["cache_enabled"]) and req.use_cache

        policies = [dict(r) for r in conn.execute("SELECT * FROM routing_policies WHERE enabled = 1").fetchall()]
        active_strategy = policies[0]["strategy"] if policies else settings_row["default_routing_strategy"]
        if req.policy_id:
            p = conn.execute("SELECT strategy FROM routing_policies WHERE id = ?", (req.policy_id,)).fetchone()
            if p:
                active_strategy = p["strategy"]

        routed_model = select_routed_model(req.prompt, active_strategy, req.models)

        models_map = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM models").fetchall()}
        providers_map = {r["name"]: dict(r) for r in conn.execute("SELECT * FROM providers").fetchall()}

        results = []
        total_cost = 0.0
        total_latency = 0

        for mid in req.models:
            model_info = models_map.get(mid) or {
                "id": mid,
                "name": mid,
                "provider": "Custom",
                "cost_per_1k": 0.002,
                "avg_latency_ms": 750,
            }
            model_name = model_info["name"]
            provider_name = model_info["provider"]

            cached = CACHE.get(req.prompt, mid, ttl_sec) if cache_enabled else None
            if cached:
                latency_ms = random.randint(12, 38)
                cost = 0.0
                text = cached["response"]
                cache_hit = True
                conn.execute("UPDATE inference_metrics SET cache_hits = cache_hits + 1 WHERE id = 1")
                conn.execute(
                    "INSERT INTO cache_activity (method, endpoint, result, latency_ms, time_ago) VALUES (?, ?, ?, ?, ?)",
                    ("GET", "/v1/chat/completions", "HIT", latency_ms, "Just now"),
                )
            else:
                t0 = time.perf_counter()
                prov = providers_map.get(provider_name, {})
                live_text = await try_live_provider(provider_name, prov.get("api_key_raw", ""), mid, req.prompt, settings_row["request_timeout"])
                if live_text:
                    text = live_text
                    latency_ms = int((time.perf_counter() - t0) * 1000)
                else:
                    base = model_info.get("avg_latency_ms", 800)
                    latency_ms = max(220, int(base + random.randint(-95, 110)))
                    text = generate_smart_response(req.prompt, model_name)

                tokens_est = max(85, len(req.prompt.split()) * 4 + len(text.split()) * 2)
                cost = round((tokens_est / 1000.0) * float(model_info["cost_per_1k"]), 4)
                if cost <= 0:
                    cost = 0.0020
                cache_hit = False

                if cache_enabled:
                    CACHE.set(req.prompt, mid, {"response": text})
                    conn.execute("UPDATE inference_metrics SET cache_misses = cache_misses + 1 WHERE id = 1")
                    conn.execute(
                        "INSERT INTO cache_activity (method, endpoint, result, latency_ms, time_ago) VALUES (?, ?, ?, ?, ?)",
                        ("SET", "/v1/chat/completions", "OK", latency_ms, "Just now"),
                    )

                conn.execute(
                    "UPDATE inference_metrics SET tokens_used = tokens_used + ? WHERE id = 1",
                    (tokens_est,),
                )

            total_cost += cost
            total_latency += latency_ms
            results.append({
                "model_id": mid,
                "model_name": model_name,
                "provider": provider_name,
                "latency_ms": latency_ms,
                "latency_formatted": format_latency(latency_ms),
                "cost": cost,
                "cost_formatted": f"${cost:.4f}",
                "cache_hit": cache_hit,
                "is_routed_primary": mid == routed_model,
                "response": text,
                "tokens": max(64, len(text.split()) * 2),
                "quality_score": round(random.uniform(91.5, 97.4), 1),
            })

            _log_obs(
                conn,
                "INFO",
                f"Routed to {model_name} (cost: ${cost:.4f})" if not cache_hit else f"Cache HIT for {model_name} ({latency_ms}ms)",
                latency_ms,
                cost,
                model_name,
            )

        conn.execute(
            "UPDATE inference_metrics SET total_requests = total_requests + ?, estimated_cost = estimated_cost + ? WHERE id = 1",
            (len(req.models), total_cost),
        )
        _log_audit(conn, "Playground Request", "divya.shettar", "/v1/chat/completions", "Success")

        return {
            "routed_model": routed_model,
            "strategy_used": active_strategy,
            "total_cost": round(total_cost, 4),
            "results": results,
            "pipeline": [
                "User Sends Request",
                "Auth & Validation",
                f"Smart Routing ({active_strategy})",
                f"AI Provider Execution ({len(results)} models)",
                "Cache (Redis)",
                "Track & Analyze",
                "Deliver Response",
            ],
        }


# ─── Routing Policies ─────────────────────────────────────────────────────────
@app.get("/v1/routing/policies")
def list_policies():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM routing_policies").fetchall()
        return [
            {
                "id": r["id"],
                "name": r["name"],
                "description": r["description"],
                "strategy": r["strategy"],
                "conditions": json.loads(r["conditions_json"]),
                "priority_order": json.loads(r["priority_order_json"]),
                "enabled": bool(r["enabled"]),
            }
            for r in rows
        ]


@app.post("/v1/routing/policies")
def create_policy(payload: RoutingPolicyCreate):
    pid = f"pol-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO routing_policies VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                pid,
                payload.name,
                payload.description,
                payload.strategy,
                json.dumps(payload.conditions),
                json.dumps(payload.priority_order),
                1 if payload.enabled else 0,
            ),
        )
        _log_audit(conn, "Create Policy", "divya.shettar", "/routing/policy", "Success")
    return {"id": pid, **payload.model_dump()}


@app.put("/v1/routing/policies/{policy_id}")
def update_policy(policy_id: str, payload: RoutingPolicyUpdate):
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM routing_policies WHERE id = ?", (policy_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Policy not found")
        cur = dict(existing)
        name = payload.name if payload.name is not None else cur["name"]
        desc = payload.description if payload.description is not None else cur["description"]
        strategy = payload.strategy if payload.strategy is not None else cur["strategy"]
        conds = json.dumps(payload.conditions) if payload.conditions is not None else cur["conditions_json"]
        prio = json.dumps(payload.priority_order) if payload.priority_order is not None else cur["priority_order_json"]
        enabled = (1 if payload.enabled else 0) if payload.enabled is not None else cur["enabled"]
        conn.execute(
            "UPDATE routing_policies SET name=?, description=?, strategy=?, conditions_json=?, priority_order_json=?, enabled=? WHERE id=?",
            (name, desc, strategy, conds, prio, enabled, policy_id),
        )
        _log_audit(conn, "Update Policy", "admin", "/routing/policy", "Success")
    return {"ok": True, "id": policy_id}


@app.delete("/v1/routing/policies/{policy_id}")
def delete_policy(policy_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM routing_policies WHERE id = ?", (policy_id,))
        _log_audit(conn, "Delete Policy", "admin", "/routing/policy", "Success")
    return {"ok": True}


@app.post("/v1/routing/test")
def test_policy(payload: Dict[str, Any]):
    strategy = payload.get("strategy", "Cost-Aware Routing")
    prompt = payload.get("sample_prompt", "Summarize quarterly cloud AI spending.")
    priority = payload.get("priority_order", ["GPT-4o (Low Cost)", "Claude 3.5 Sonnet", "Gemini 1.5 Pro"])
    selected = priority[0] if priority else "GPT-4o (Low Cost)"
    if "latency" in strategy.lower() or "performance" in strategy.lower():
        selected = priority[-1] if priority else "Gemini 1.5 Pro"
    return {
        "status": "passed",
        "selected_model": selected,
        "estimated_latency_ms": random.randint(240, 420),
        "estimated_cost": "$0.0018",
        "fallback_chain": priority,
        "evaluated_prompt": prompt,
    }


# ─── Benchmarking & Evaluation ────────────────────────────────────────────────
@app.get("/v1/benchmark/results")
def get_benchmarks():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM benchmarks ORDER BY id DESC LIMIT 10").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["series"] = json.loads(d.pop("series_json"))
            out.append(d)
        return out


@app.post("/v1/benchmark/run")
def run_benchmark(req: BenchmarkRequest):
    scale = max(0.5, min(2.0, req.users / 1000.0))
    throughput = int(842 * (0.85 + random.random() * 0.3) * (1.0 if scale <= 1 else 1.15))
    avg_lat = int(340 + scale * 45 + random.randint(-20, 35))
    err_rate = round(max(0.02, 0.08 * scale + random.uniform(0.0, 0.06)), 2)
    cache_hit = round(random.uniform(86.5, 92.4), 1)
    series = [
        {"time": f"{i}m", "throughput": int(throughput * (0.65 + i * 0.075)), "latency": int(avg_lat * (0.78 + i * 0.05))}
        for i in range(6)
    ]
    with get_db() as conn:
        conn.execute(
            "INSERT INTO benchmarks (test_type, users, duration, throughput, avg_latency, error_rate, cache_hit_rate, series_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (req.test_type, req.users, req.duration, throughput, avg_lat, err_rate, cache_hit, json.dumps(series), now_audit_time()),
        )
        _log_audit(conn, "Run Benchmark", "divya.shettar", "/benchmark", "Success")
        _log_obs(conn, "INFO", f"Benchmark {req.test_type} ({req.users} users) finished: {throughput} req/s", avg_lat, 0.042, "Router")
    return {
        "test_type": req.test_type,
        "users": req.users,
        "duration": req.duration,
        "throughput": throughput,
        "avg_latency": avg_lat,
        "error_rate": err_rate,
        "cache_hit_rate": cache_hit,
        "series": series,
        "created_at": now_audit_time(),
    }


@app.get("/v1/evaluations")
def get_evaluations():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM evaluations ORDER BY id DESC LIMIT 10").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["results"] = json.loads(d.pop("results_json"))
            out.append(d)
        return out


@app.post("/v1/evaluations/run")
def run_evaluation(req: EvaluationRequest):
    model_names = {
        "gpt-4o": ("GPT-4o", 94.2, 1.2, 0.002),
        "claude-3.5-sonnet": ("Claude 3.5 Sonnet", 92.8, 1.4, 0.003),
        "gemini-1.5-pro": ("Gemini 1.5 Pro", 91.7, 1.6, 0.001),
        "mistral-large": ("Mistral Large", 90.4, 1.1, 0.001),
    }
    results = []
    for mid in req.models:
        label, base_score, base_lat, cost = model_names.get(mid, (mid, 90.5, 1.3, 0.002))
        score = round(min(98.9, base_score + random.uniform(-1.1, 1.4)), 1)
        lat = round(max(0.7, base_lat + random.uniform(-0.2, 0.25)), 1)
        results.append({
            "model": label,
            "score": score,
            "latency": lat,
            "cost": cost,
            "accuracy": score,
            "latencyScore": int(max(60, min(96, 105 - lat * 18))),
        })
    results.sort(key=lambda x: x["score"], reverse=True)
    with get_db() as conn:
        conn.execute(
            "INSERT INTO evaluations (task, results_json, created_at) VALUES (?, ?, ?)",
            (req.task, json.dumps(results), now_audit_time()),
        )
        _log_audit(conn, "Run Evaluation", "divya.shettar", "/evaluations", "Success")
    return {"task": req.task, "results": results, "created_at": now_audit_time()}


# ─── Observability ────────────────────────────────────────────────────────────
@app.get("/v1/observability")
def get_observability():
    with get_db() as conn:
        logs = [dict(r) for r in conn.execute("SELECT * FROM observability_logs ORDER BY id DESC LIMIT 30").fetchall()]
        m = dict(conn.execute("SELECT * FROM inference_metrics WHERE id = 1").fetchone())
        traces = [
            {
                "trace_id": l["trace_id"],
                "service": f"inference-router → {l['model']}",
                "latency_ms": l["latency_ms"],
                "cost": l["cost"],
                "status": "WARN" if l["level"] == "WARN" else "OK",
                "spans": [
                    {"name": "auth.validate", "duration_ms": 14, "status": "OK"},
                    {"name": "routing.policy_eval", "duration_ms": 18, "status": "OK"},
                    {"name": "cache.redis_lookup", "duration_ms": 4, "status": "OK"},
                    {"name": f"provider.{l['model'].lower().replace(' ', '_')}", "duration_ms": max(30, l["latency_ms"] - 36), "status": "OK"},
                ],
            }
            for l in logs[:8]
        ]
        return {
            "kpis": {
                "request_rate": "1.2K/min",
                "request_rate_delta": "8.4%",
                "error_rate": "0.12%",
                "error_rate_delta": "0.02%",
                "p95_latency": f"{max(380, m['avg_latency_ms'] + 281)}ms",
                "p95_delta": "12.1%",
                "active_users": "2.8K",
                "active_users_delta": "6.7%",
            },
            "logs": logs,
            "traces": traces,
        }


# ─── Providers ────────────────────────────────────────────────────────────────
@app.get("/v1/providers")
def list_providers():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM providers").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["enabled"] = bool(d["enabled"])
            d["sparkline"] = json.loads(d.pop("sparkline_json"))
            d.pop("api_key_raw", None)
            out.append(d)
        return out


@app.post("/v1/providers")
def add_provider(payload: ProviderCreate):
    pid = payload.name.lower().replace(" ", "-")
    masked = (payload.api_key[:6] + "••••••••" + payload.api_key[-4:]) if len(payload.api_key or "") > 10 else "sk-••••••••demo"
    with get_db() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO providers VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (pid, payload.name, payload.models_summary, 1, 99.4, 52, 5.0, "Online", masked, payload.api_key or "", json.dumps([48, 50, 52, 51, 53, 52, 50, 52, 51, 52])),
        )
        _log_audit(conn, "Add Provider", "admin", f"/providers/{pid}", "Success")
    return {"id": pid, "name": payload.name}


@app.put("/v1/providers/{provider_id}")
def update_provider(provider_id: str, payload: ProviderUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM providers WHERE id = ?", (provider_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Provider not found")
        cur = dict(row)
        enabled = (1 if payload.enabled else 0) if payload.enabled is not None else cur["enabled"]
        raw = payload.api_key if payload.api_key is not None else cur["api_key_raw"]
        masked = cur["api_key_masked"]
        if payload.api_key is not None and len(payload.api_key) >= 8:
            masked = payload.api_key[:6] + "••••••••" + payload.api_key[-4:]
        conn.execute(
            "UPDATE providers SET enabled=?, api_key_raw=?, api_key_masked=? WHERE id=?",
            (enabled, raw, masked, provider_id),
        )
        _log_audit(conn, "Update Provider", "admin", f"/providers/{provider_id}", "Success")
    return {"ok": True}


# ─── Model Registry ───────────────────────────────────────────────────────────
@app.get("/v1/models")
def list_models():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM models").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["badges"] = json.loads(d.pop("badges_json"))
            d["enabled"] = bool(d["enabled"])
            out.append(d)
        return out


@app.post("/v1/models")
def register_model(payload: ModelCreate):
    mid = payload.name.lower().replace(" ", "-")
    with get_db() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO models VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (mid, payload.name, payload.provider, json.dumps(payload.badges), payload.context_window, payload.cost_per_1k, 650, 1 if payload.enabled else 0, f"Custom registered {payload.provider} model."),
        )
        _log_audit(conn, "Register Model", "divya.shettar", f"/models/{mid}", "Success")
    return {"id": mid, **payload.model_dump()}


@app.put("/v1/models/{model_id}")
def toggle_model(model_id: str, payload: ModelUpdate):
    with get_db() as conn:
        if payload.enabled is not None:
            conn.execute("UPDATE models SET enabled = ? WHERE id = ?", (1 if payload.enabled else 0, model_id))
            _log_audit(conn, "Toggle Model", "admin", f"/models/{model_id}", "Success")
    return {"ok": True}


# ─── Prompt Management ────────────────────────────────────────────────────────
@app.get("/v1/prompts")
def list_prompts():
    with get_db() as conn:
        return [dict(r) for r in conn.execute("SELECT * FROM prompts ORDER BY uses DESC").fetchall()]


@app.post("/v1/prompts")
def create_prompt(payload: PromptCreate):
    pid = f"p-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO prompts VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (pid, payload.name, payload.description, payload.content, payload.category, payload.scope, 1, now_audit_time()[:11]),
        )
        _log_audit(conn, "Create Prompt", "divya.shettar", "/prompts", "Success")
    return {"id": pid, **payload.model_dump(), "uses": 1}


@app.put("/v1/prompts/{prompt_id}")
def update_prompt(prompt_id: str, payload: PromptUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM prompts WHERE id = ?", (prompt_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Prompt not found")
        cur = dict(row)
        conn.execute(
            "UPDATE prompts SET name=?, description=?, content=?, category=?, scope=?, uses=? WHERE id=?",
            (
                payload.name or cur["name"],
                payload.description or cur["description"],
                payload.content or cur["content"],
                payload.category or cur["category"],
                payload.scope or cur["scope"],
                cur["uses"] + (1 if payload.increment_use else 0),
                prompt_id,
            ),
        )
    return {"ok": True}


@app.delete("/v1/prompts/{prompt_id}")
def delete_prompt(prompt_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM prompts WHERE id = ?", (prompt_id,))
    return {"ok": True}


# ─── API Keys ─────────────────────────────────────────────────────────────────
@app.get("/v1/keys")
def list_keys():
    with get_db() as conn:
        keys = [dict(r) for r in conn.execute("SELECT * FROM api_keys").fetchall()]
        total = len(keys)
        active = sum(1 for k in keys if k["status"] == "Active")
        expired = sum(1 for k in keys if k["status"] == "Expired")
        return {
            "summary": {"total": total, "active": active, "expired": expired, "secure_pct": "100%"},
            "keys": keys,
        }


@app.post("/v1/keys")
def create_key(payload: ApiKeyCreate):
    kid = f"key-{uuid.uuid4().hex[:6]}"
    rand = secrets.token_hex(12)
    suffix = rand[-4:]
    full_key = f"sk-inf-{rand}"
    masked = f"sk-••••••••••••••{suffix}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO api_keys VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (kid, payload.name, payload.description, masked, full_key, "Active", "2025-12-01", "2026-12-01"),
        )
        _log_audit(conn, "Create API Key", "divya.shettar", "/keys", "Success")
    return {"id": kid, "name": payload.name, "masked_key": masked, "full_key": full_key, "status": "Active"}


@app.delete("/v1/keys/{key_id}")
def delete_key(key_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM api_keys WHERE id = ?", (key_id,))
        _log_audit(conn, "Delete API Key", "divya.shettar", "/keys", "Success")
    return {"ok": True}


# ─── Team & Access ────────────────────────────────────────────────────────────
@app.get("/v1/team")
def get_team():
    with get_db() as conn:
        members = [dict(r) for r in conn.execute("SELECT * FROM team_members").fetchall()]
        invitations = [dict(r) for r in conn.execute("SELECT * FROM team_invitations").fetchall()]
        return {"members": members, "invitations": invitations}


@app.post("/v1/team/invite")
def invite_member(payload: TeamInviteRequest):
    iid = f"inv-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute("INSERT INTO team_invitations VALUES (?, ?, ?, ?)", (iid, payload.email, payload.role, "Invited just now"))
        _log_audit(conn, "Invite Member", "divya.shettar", "/team/invite", "Success")
    return {"id": iid, "email": payload.email, "role": payload.role, "invited_ago": "Invited just now"}


@app.put("/v1/team/{member_id}/role")
def update_member_role(member_id: str, payload: TeamRoleUpdate):
    with get_db() as conn:
        conn.execute("UPDATE team_members SET role = ? WHERE id = ?", (payload.role, member_id))
        _log_audit(conn, "Update Member Role", "divya.shettar", f"/team/{member_id}", "Success")
    return {"ok": True}


@app.delete("/v1/team/invitations/{inv_id}")
def cancel_invitation(inv_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM team_invitations WHERE id = ?", (inv_id,))
        _log_audit(conn, "Cancel Invitation", "divya.shettar", "/team/invite", "Success")
    return {"ok": True}


@app.post("/v1/team/invitations/{inv_id}/resend")
def resend_invitation(inv_id: str):
    with get_db() as conn:
        conn.execute("UPDATE team_invitations SET invited_ago = 'Resent just now' WHERE id = ?", (inv_id,))
    return {"ok": True}


# ─── Billing & Usage ──────────────────────────────────────────────────────────
@app.get("/v1/billing")
def get_billing(period: str = Query("Last 30 Days")):
    with get_db() as conn:
        m = dict(conn.execute("SELECT * FROM inference_metrics WHERE id = 1").fetchone())
        providers = [dict(r) for r in conn.execute("SELECT name, usage_pct FROM providers WHERE usage_pct > 0").fetchall()]
        trend = [
            {"date": "Nov 1", "cost": 10.40},
            {"date": "Nov 5", "cost": 14.20},
            {"date": "Nov 8", "cost": 13.10},
            {"date": "Nov 12", "cost": 17.80},
            {"date": "Nov 15", "cost": 16.50},
            {"date": "Nov 19", "cost": 18.90},
            {"date": "Nov 22", "cost": 24.80},
            {"date": "Nov 26", "cost": 21.40},
            {"date": "Nov 30", "cost": 24.80},
        ]
        history = [
            {"date": "Nov 30, 2025", "amount": "$24.80", "status": "Paid"},
            {"date": "Oct 31, 2025", "amount": "$22.15", "status": "Paid"},
            {"date": "Sep 30, 2025", "amount": "$19.40", "status": "Paid"},
        ]
        return {
            "period": period,
            "total_cost": "$24.80" if period == "Last 30 Days" else "$66.35",
            "cost_delta": "12%",
            "tokens_used": f"{m['tokens_used'] / 1_000_000:.1f}M",
            "tokens_delta": "8%",
            "cost_savings": f"${m['cost_savings']:.2f}",
            "savings_delta": "20%",
            "cost_trend": trend,
            "usage_breakdown": providers,
            "billing_history": history,
        }


# ─── Cache Management ─────────────────────────────────────────────────────────
@app.get("/v1/cache")
def get_cache():
    with get_db() as conn:
        s = dict(conn.execute("SELECT cache_enabled, cache_ttl, cache_max_memory, cache_eviction FROM settings WHERE id = 1").fetchone())
        m = dict(conn.execute("SELECT cache_hits, cache_misses FROM inference_metrics WHERE id = 1").fetchone())
        activity = [dict(r) for r in conn.execute("SELECT * FROM cache_activity ORDER BY id DESC LIMIT 10").fetchall()]
        total = max(1, m["cache_hits"] + m["cache_misses"])
        hit_rate = round((m["cache_hits"] / total) * 100, 1)
        return {
            "hit_rate": hit_rate,
            "total_hits": m["cache_hits"],
            "total_misses": m["cache_misses"],
            "settings": {
                "enabled": bool(s["cache_enabled"]),
                "default_ttl": s["cache_ttl"],
                "max_memory": s["cache_max_memory"],
                "eviction_policy": s["cache_eviction"],
            },
            "stats": {
                "memory_usage": f"{356 + CACHE.key_count * 2} MB",
                "keys_stored": f"{124 + CACHE.key_count}K",
                "avg_get_ms": "2.1 ms",
                "avg_set_ms": "3.4 ms",
                "sparkline": [32, 38, 35, 44, 41, 49, 46, 52, 48, 55],
            },
            "activity": activity,
        }


@app.put("/v1/cache")
def update_cache_settings(payload: CacheSettingsUpdate):
    with get_db() as conn:
        s = dict(conn.execute("SELECT cache_enabled, cache_ttl, cache_max_memory, cache_eviction FROM settings WHERE id = 1").fetchone())
        conn.execute(
            "UPDATE settings SET cache_enabled=?, cache_ttl=?, cache_max_memory=?, cache_eviction=? WHERE id=1",
            (
                (1 if payload.enabled else 0) if payload.enabled is not None else s["cache_enabled"],
                payload.default_ttl or s["cache_ttl"],
                payload.max_memory or s["cache_max_memory"],
                payload.eviction_policy or s["cache_eviction"],
            ),
        )
        _log_audit(conn, "Update Cache Settings", "admin", "/cache", "Success")
    return {"ok": True}


@app.post("/v1/cache/clear")
def clear_cache():
    cleared = CACHE.clear()
    with get_db() as conn:
        conn.execute(
            "INSERT INTO cache_activity (method, endpoint, result, latency_ms, time_ago) VALUES (?, ?, ?, ?, ?)",
            ("FLUSH", "/api/cache", "CLEARED", 1, "Just now"),
        )
        _log_audit(conn, "Clear Cache", "admin", "/cache/clear", "Success")
    return {"cleared_keys": cleared, "ok": True}


# ─── Rate Limits ──────────────────────────────────────────────────────────────
@app.get("/v1/rate-limits")
def get_rate_limits():
    with get_db() as conn:
        s = dict(conn.execute("SELECT global_rpm, global_rph, global_concurrent FROM settings WHERE id = 1").fetchone())
        rules = [dict(r) for r in conn.execute("SELECT * FROM rate_limit_rules").fetchall()]
        for r in rules:
            r["enabled"] = bool(r["enabled"])
        return {"global_limits": s, "rules": rules}


@app.put("/v1/rate-limits/global")
def update_global_limits(payload: GlobalRateLimitsUpdate):
    with get_db() as conn:
        conn.execute(
            "UPDATE settings SET global_rpm=?, global_rph=?, global_concurrent=? WHERE id=1",
            (payload.requests_per_minute, payload.requests_per_hour, payload.concurrent_requests),
        )
        _log_audit(conn, "Update Global Rate Limits", "admin", "/rate-limits", "Success")
    return {"ok": True}


@app.post("/v1/rate-limits/rules")
def create_rate_limit_rule(payload: RateLimitRuleCreate):
    rid = f"rl-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO rate_limit_rules VALUES (?, ?, ?, ?, ?, ?)",
            (rid, payload.endpoint, payload.limit_str, payload.window, payload.action, 1 if payload.enabled else 0),
        )
        _log_audit(conn, "Create Rate Limit Rule", "admin", payload.endpoint, "Success")
    return {"id": rid, **payload.model_dump()}


@app.put("/v1/rate-limits/rules/{rule_id}")
def update_rate_limit_rule(rule_id: str, payload: RateLimitRuleUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM rate_limit_rules WHERE id = ?", (rule_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Rule not found")
        cur = dict(row)
        conn.execute(
            "UPDATE rate_limit_rules SET endpoint=?, limit_str=?, window=?, action=?, enabled=? WHERE id=?",
            (
                payload.endpoint or cur["endpoint"],
                payload.limit_str or cur["limit_str"],
                payload.window or cur["window"],
                payload.action or cur["action"],
                (1 if payload.enabled else 0) if payload.enabled is not None else cur["enabled"],
                rule_id,
            ),
        )
    return {"ok": True}


@app.delete("/v1/rate-limits/rules/{rule_id}")
def delete_rate_limit_rule(rule_id: str):
    with get_db() as conn:
        conn.execute("DELETE FROM rate_limit_rules WHERE id = ?", (rule_id,))
        _log_audit(conn, "Delete Rate Limit Rule", "admin", "/rate-limits", "Success")
    return {"ok": True}


# ─── Security Center & Agent Governance ───────────────────────────────────────
@app.get("/v1/security")
def get_security():
    with get_db() as conn:
        agents = [dict(r) for r in conn.execute("SELECT * FROM agent_registry").fetchall()]
        return {
            "status": "All Systems Secure",
            "kpis": {
                "security_score": "98.7%",
                "score_delta": "+0.2%",
                "blocked_threats": 427,
                "threats_delta": "12%",
                "failed_logins": 23,
                "logins_delta": "-18%",
                "active_sessions": "1.2k",
                "sessions_delta": "+8%",
            },
            "activity_chart": [
                {"day": "Mon", "good": 320, "threats": 28},
                {"day": "Tue", "good": 410, "threats": 35},
                {"day": "Wed", "good": 520, "threats": 42},
                {"day": "Thu", "good": 390, "threats": 24},
                {"day": "Fri", "good": 490, "threats": 31},
                {"day": "Sat", "good": 560, "threats": 29},
                {"day": "Sun", "good": 610, "threats": 18},
            ],
            "recent_events": [
                {"title": "Successful login from Mangalore", "tone": "emerald", "time": "2m ago"},
                {"title": "Blocked suspicious request", "tone": "rose", "time": "5m ago"},
                {"title": "API key used", "tone": "sky", "time": "8m ago"},
                {"title": "New device login", "tone": "amber", "time": "12m ago"},
                {"title": "Rate limit triggered", "tone": "amber", "time": "15m ago"},
            ],
            "agent_registry": agents,
            "policy_packs": [
                {"name": "EU AI ACT", "coverage": 87, "label": "87% covered", "tone": "violet"},
                {"name": "NIST AI RMF GENAI PROFILE", "coverage": 94, "label": "94%", "tone": "violet"},
                {"name": "ISO 42001", "coverage": 78, "label": "78%", "tone": "violet"},
                {"name": "SOC 2", "coverage": 100, "label": "100%", "tone": "emerald"},
            ],
            "runtime_enforcement": {
                "invocation": "chat-policy-prod",
                "total_time": "5.6s",
                "status": "OK",
                "latency_added": "38 ms",
                "steps": [
                    {"name": "openai.chat.completions", "duration": "340ms", "status": "OK", "meta": []},
                    {"name": "retrieval.search", "duration": "280ms", "status": "OK", "meta": []},
                    {"name": "tool_call.transfer_funds", "duration": "(amount=1000000)", "status": "BLOCKED", "meta": ["policy.2.4", "EU AI ACT Art.10"]},
                ],
            },
        }


@app.put("/v1/security/agents/{agent_id}")
def approve_agent(agent_id: str, payload: AgentApprovalUpdate):
    with get_db() as conn:
        conn.execute(
            "UPDATE agent_registry SET approved_by=?, risk_tier=? WHERE id=?",
            (payload.approved_by, payload.risk_tier, agent_id),
        )
        _log_audit(conn, "Approve Agent Policy", payload.approved_by, f"/agents/{agent_id}", "Success")
    return {"ok": True}


# ─── Audit Logs ───────────────────────────────────────────────────────────────
@app.get("/v1/audit-logs")
def get_audit_logs(
    event: str = Query("All Events"),
    user: str = Query("All Users"),
    resource: str = Query("All Resources"),
):
    with get_db() as conn:
        rows = [dict(r) for r in conn.execute("SELECT * FROM audit_logs ORDER BY id DESC").fetchall()]
        filtered = []
        for r in rows:
            if event != "All Events" and r["event"] != event:
                continue
            if user != "All Users" and r["user"] != user:
                continue
            if resource != "All Resources" and r["resource"] != resource:
                continue
            filtered.append(r)
        return filtered


@app.get("/v1/audit-logs/export")
def export_audit_logs(format: str = Query("csv")):
    with get_db() as conn:
        rows = [dict(r) for r in conn.execute("SELECT time_str, event, user, resource, ip_address, status FROM audit_logs ORDER BY id DESC").fetchall()]
    if format.lower() == "json":
        return rows
    lines = ["Time,Event,User,Resource,IP Address,Status"]
    for r in rows:
        lines.append(f"\"{r['time_str']}\",{r['event']},{r['user']},{r['resource']},{r['ip_address']},{r['status']}")
    return PlainTextResponse("\n".join(lines), media_type="text/csv")


# ─── Settings ─────────────────────────────────────────────────────────────────
@app.get("/v1/settings")
def get_settings():
    with get_db() as conn:
        s = dict(conn.execute("SELECT * FROM settings WHERE id = 1").fetchone())
        s["notifications"] = json.loads(s.pop("notifications_json"))
        s["integrations"] = json.loads(s.pop("integrations_json"))
        s["cache_enabled"] = bool(s["cache_enabled"])
        return s


@app.put("/v1/settings")
def update_settings(payload: SettingsUpdate):
    with get_db() as conn:
        cur = dict(conn.execute("SELECT * FROM settings WHERE id = 1").fetchone())
        conn.execute(
            """
            UPDATE settings SET
                instance_name=?, environment=?, default_routing_policy=?,
                default_routing_strategy=?, request_timeout=?, max_retries=?,
                rate_limit_rpm=?, notifications_json=?, integrations_json=?
            WHERE id=1
            """,
            (
                payload.instance_name or cur["instance_name"],
                payload.environment or cur["environment"],
                payload.default_routing_policy or cur["default_routing_policy"],
                payload.default_routing_strategy or cur["default_routing_strategy"],
                payload.request_timeout if payload.request_timeout is not None else cur["request_timeout"],
                payload.max_retries if payload.max_retries is not None else cur["max_retries"],
                payload.rate_limit_rpm if payload.rate_limit_rpm is not None else cur["rate_limit_rpm"],
                json.dumps(payload.notifications) if payload.notifications is not None else cur["notifications_json"],
                json.dumps(payload.integrations) if payload.integrations is not None else cur["integrations_json"],
            ),
        )
        _log_audit(conn, "Update Settings", "admin", "/settings", "Success")
    return {"ok": True}


@app.post("/v1/settings/reset")
def reset_settings():
    CACHE.clear()
    with get_db() as conn:
        seed_if_empty(conn, force=True)
        _log_audit(conn, "Reset All Settings", "admin", "/settings/reset", "Success")
    return {"ok": True}


# ─── Support Ticket ───────────────────────────────────────────────────────────
@app.post("/v1/support/ticket")
def submit_support_ticket(payload: SupportTicketCreate):
    tid = f"SUP-{random.randint(1000, 9999)}"
    with get_db() as conn:
        _log_audit(conn, "Support Ticket", payload.email, f"/support/{tid}", "Success")
    return {"ticket_id": tid, "status": "received", "message": f"Ticket {tid} created. Our engineering team will respond shortly."}


# ─── Workflow Automation (Panel 28) ───────────────────────────────────────────
@app.get("/v1/workflows")
def list_workflows():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM workflows").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["auto_retry"] = bool(d["auto_retry"])
            d["fallback_enabled"] = bool(d["fallback_enabled"])
            d["cache_results"] = bool(d["cache_results"])
            out.append(d)
        return out


@app.post("/v1/workflows")
def create_workflow(payload: WorkflowCreate):
    wid = f"wf-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO workflows VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (wid, payload.name, payload.description, "Active", 1, 1, 1, "Just now", 99.5, payload.category),
        )
        _log_audit(conn, "Create Workflow", "divya.shettar", f"/workflows/{wid}", "Success")
    return {"id": wid, **payload.model_dump(), "status": "Active", "auto_retry": True, "fallback_enabled": True, "cache_results": True, "last_run": "Just now", "success_rate": 99.5}


@app.put("/v1/workflows/{workflow_id}")
def update_workflow(workflow_id: str, payload: WorkflowUpdate):
    with get_db() as conn:
        row = conn.execute("SELECT * FROM workflows WHERE id = ?", (workflow_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Workflow not found")
        cur = dict(row)
        conn.execute(
            "UPDATE workflows SET auto_retry=?, fallback_enabled=?, cache_results=? WHERE id=?",
            (
                (1 if payload.auto_retry else 0) if payload.auto_retry is not None else cur["auto_retry"],
                (1 if payload.fallback_enabled else 0) if payload.fallback_enabled is not None else cur["fallback_enabled"],
                (1 if payload.cache_results else 0) if payload.cache_results is not None else cur["cache_results"],
                workflow_id,
            ),
        )
    return {"ok": True}


@app.post("/v1/workflows/{workflow_id}/run")
def run_workflow(workflow_id: str):
    with get_db() as conn:
        conn.execute("UPDATE workflows SET last_run = 'Just now' WHERE id = ?", (workflow_id,))
        _log_obs(conn, "INFO", f"Executed workflow {workflow_id} across GPT-4o / Claude 3.5 / Gemini 1.5", 412, 0.0024, "WorkflowEngine")
    return {"ok": True, "latency_ms": 412}


# ─── Request Tracing (Panel 29) ───────────────────────────────────────────────
@app.get("/v1/tracing")
def list_traces(q: str = Query("")):
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM request_traces").fetchall()
        traces = []
        for r in rows:
            d = dict(r)
            d["steps"] = json.loads(d.pop("steps_json"))
            if q and q.lower() not in d["request_id"].lower() and q.lower() not in d["model"].lower():
                continue
            traces.append(d)
        trend = [
            {"time": "11:35", "latency": 410},
            {"time": "11:40", "latency": 678},
            {"time": "11:45", "latency": 1240},
            {"time": "11:50", "latency": 820},
            {"time": "11:55", "latency": 740},
            {"time": "11:59", "latency": 856},
        ]
        return {"traces": traces, "latency_trend": trend}


# ─── Intelligent Routing Rules (Panel 30) ─────────────────────────────────────
@app.get("/v1/routing/intelligent-rules")
def list_intelligent_rules():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM intelligent_rules").fetchall()
        out = []
        for r in rows:
            d = dict(r)
            d["conditions"] = json.loads(d.pop("conditions_json"))
            out.append(d)
        return out


@app.post("/v1/routing/intelligent-rules")
def create_intelligent_rule(payload: IntelligentRuleCreate):
    rid = f"ir-{uuid.uuid4().hex[:6]}"
    with get_db() as conn:
        conn.execute(
            "INSERT INTO intelligent_rules VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                rid,
                payload.name,
                "Active",
                payload.description,
                "Active",
                json.dumps(payload.conditions),
                payload.prefer_models,
                payload.fallback_model,
                "Estimated ~25% cost/latency optimization based on active workload profile.",
            ),
        )
        _log_audit(conn, "Create Routing Rule", "divya.shettar", f"/routing/rules/{rid}", "Success")
    return {"id": rid, "ok": True}


# ─── Semantic Cache (Panel 31) ────────────────────────────────────────────────
@app.get("/v1/semantic-cache")
def get_semantic_cache():
    with get_db() as conn:
        cfg = dict(conn.execute("SELECT * FROM semantic_cache_config WHERE id = 1").fetchone())
        cfg["enabled"] = bool(cfg["enabled"])
        cfg["auto_invalidation"] = bool(cfg["auto_invalidation"])
        return {
            "config": cfg,
            "insights_chart": [
                {"time": "11:30", "hits": 58, "misses": 42},
                {"time": "11:40", "hits": 71, "misses": 29},
                {"time": "12:00", "hits": 68, "misses": 32},
                {"time": "2:00", "hits": 76, "misses": 24},
                {"time": "4:00", "hits": 89, "misses": 11},
                {"time": "6:00", "hits": 92.5, "misses": 7.5},
            ],
        }


@app.put("/v1/semantic-cache")
def update_semantic_cache(payload: SemanticCacheUpdate):
    with get_db() as conn:
        cur = dict(conn.execute("SELECT * FROM semantic_cache_config WHERE id = 1").fetchone())
        conn.execute(
            "UPDATE semantic_cache_config SET enabled=?, auto_invalidation=?, ttl_hours=? WHERE id=1",
            (
                (1 if payload.enabled else 0) if payload.enabled is not None else cur["enabled"],
                (1 if payload.auto_invalidation else 0) if payload.auto_invalidation is not None else cur["auto_invalidation"],
                payload.ttl_hours if payload.ttl_hours is not None else cur["ttl_hours"],
            ),
        )
        _log_audit(conn, "Update Semantic Cache", "admin", "/semantic-cache", "Success")
    return {"ok": True}


# ─── Cost Optimization (Panel 32) ─────────────────────────────────────────────
@app.get("/v1/cost-optimization")
def get_cost_optimization(period: str = Query("Last 30 Days")):
    with get_db() as conn:
        s = dict(conn.execute("SELECT * FROM cost_optimization_config WHERE id = 1").fetchone())
        return {
            "period": period,
            "kpis": {
                "total_cost": "$892.40" if period == "Last 30 Days" else "$2,410.80",
                "total_cost_delta": "15.7%",
                "savings": "$243.20" if period == "Last 30 Days" else "$718.50",
                "savings_delta": "22.5%",
                "cost_efficiency": "72.3%",
                "avg_latency": "1.2s",
            },
            "strategies": {
                "use_cheaper_models": bool(s["use_cheaper_models"]),
                "enable_intelligent_caching": bool(s["enable_intelligent_caching"]),
                "optimize_routing_rules": bool(s["optimize_routing_rules"]),
                "set_usage_limits": bool(s["set_usage_limits"]),
            },
            "cost_trend": [
                {"date": "Nov 1", "cost": 1280, "savings": 310},
                {"date": "Nov 8", "cost": 1140, "savings": 390},
                {"date": "Nov 15", "cost": 1020, "savings": 460},
                {"date": "Nov 22", "cost": 940, "savings": 520},
                {"date": "Nov 30", "cost": 892, "savings": 610},
            ],
            "top_drivers": [
                {"name": "GPT-4o", "pct": 42.7, "color": "from-violet-500 to-indigo-500"},
                {"name": "Claude 3.5", "pct": 34.1, "color": "from-sky-400 to-cyan-500"},
                {"name": "Gemini 1.5", "pct": 23.2, "color": "from-amber-400 to-orange-500"},
            ],
        }


@app.put("/v1/cost-optimization")
def update_cost_optimization(payload: CostStrategyUpdate):
    with get_db() as conn:
        conn.execute(
            "UPDATE cost_optimization_config SET use_cheaper_models=?, enable_intelligent_caching=?, optimize_routing_rules=?, set_usage_limits=? WHERE id=1",
            (
                1 if payload.use_cheaper_models else 0,
                1 if payload.enable_intelligent_caching else 0,
                1 if payload.optimize_routing_rules else 0,
                1 if payload.set_usage_limits else 0,
            ),
        )
        _log_audit(conn, "Update Cost Strategy", "admin", "/cost-optimization", "Success")
    return {"ok": True}


# ─── System Administration (Panel 33) ─────────────────────────────────────────
@app.get("/v1/admin")
def get_admin_info():
    with get_db() as conn:
        backups = [dict(r) for r in conn.execute("SELECT * FROM system_backups ORDER BY created_at DESC").fetchall()]
        s = dict(conn.execute("SELECT environment FROM settings WHERE id = 1").fetchone())
        return {
            "system_info": {
                "version": "v1.4.2",
                "uptime": "12d 4h 32m",
                "environment": s["environment"],
                "database": "SQLite / PostgreSQL 16.2",
                "cache": "Redis 7.4.0",
            },
            "resources": {
                "cpu": 78,
                "memory": 64,
                "disk": 52,
            },
            "backups": backups,
        }


@app.post("/v1/admin/action/{action_name}")
def run_admin_action(action_name: str):
    with get_db() as conn:
        if action_name == "clear-cache":
            CACHE.clear()
            _log_audit(conn, "Admin Clear Cache", "admin", "/admin/clear-cache", "Success")
            return {"ok": True, "message": "Redis & inference caches cleared cleanly."}
        if action_name == "create-backup":
            bid = f"bk-{uuid.uuid4().hex[:5]}"
            conn.execute(
                "INSERT INTO system_backups VALUES (?, ?, ?, ?)",
                (bid, f"inferenceos-snapshot-{bid}", random.randint(135, 165), now_audit_time()),
            )
            _log_audit(conn, "Create Backup", "admin", "/admin/backup", "Success")
            return {"ok": True, "message": f"Backup snapshot {bid} created successfully."}
        if action_name == "restart-services":
            _log_audit(conn, "Restart Services", "admin", "/admin/restart", "Success")
            return {"ok": True, "message": "Router workers & telemetry collectors gracefully reloaded."}
        _log_audit(conn, "Run Health Check", "admin", "/admin/health-check", "Success")
        return {"ok": True, "message": "All 6 core services & 4 AI providers passed health diagnostics."}


# ─── AI Workflow Command Center (Image 2) ─────────────────────────────────────
@app.get("/v1/command-center")
def get_command_center(period: str = Query("This month")):
    with get_db() as conn:
        approvals = [dict(r) for r in conn.execute("SELECT * FROM command_approvals").fetchall()]
        approved_cnt = sum(1 for a in approvals if a["status"] == "Approved")
        rate = min(99, 92 + approved_cnt * 2)
        return {
            "kpis": {
                "monthly_spend": "$48,320" if period == "This month" else "$141,850",
                "spend_delta": "12.4% vs last month",
                "workflow_health": "98.6%",
                "health_delta": "2.1% vs last week",
                "approval_rate": f"{rate}%",
                "approval_delta": "3.4% vs last week",
                "active_agents": 18,
                "agents_delta": "2 vs last week",
            },
            "approvals": approvals,
            "cost_pulse": [
                {"date": "May 1", "spend": 1450},
                {"date": "May 5", "spend": 1720},
                {"date": "May 8", "spend": 1910},
                {"date": "May 12", "spend": 2180},
                {"date": "May 15", "spend": 1840},
                {"date": "May 19", "spend": 2360},
                {"date": "May 22", "spend": 2520},
                {"date": "May 24", "spend": 2840},
                {"date": "May 29", "spend": 2410},
            ],
            "agent_health": [
                {"name": "Support Copilot", "meta": "v2.4.1 · 98.2%", "status": "Healthy", "spark": [94, 96, 95, 98, 97, 99, 98]},
                {"name": "Doc Agent", "meta": "v1.8.3 · 97.1%", "status": "Healthy", "spark": [92, 95, 94, 96, 97, 96, 97]},
                {"name": "Policy Agent", "meta": "v1.6.2 · 99.0%", "status": "Healthy", "spark": [97, 98, 99, 98, 99, 99, 99]},
            ],
            "alerts": [
                {"id": "al1", "title": "High cost spike detected", "detail": "Invoice Agent · May 24, 2:14 PM", "tone": "amber"},
                {"id": "al2", "title": "Fallback volume increased", "detail": "22% higher than usual", "tone": "sky"},
            ],
        }


@app.put("/v1/command-center/approvals/{approval_id}")
def update_command_approval(approval_id: str, payload: CommandApprovalUpdate):
    with get_db() as conn:
        conn.execute("UPDATE command_approvals SET status = ? WHERE id = ?", (payload.status, approval_id))
        _log_audit(conn, "Workflow Approval", "sarah.chen", f"/command-center/approvals/{approval_id}", "Success")
    return {"ok": True}
