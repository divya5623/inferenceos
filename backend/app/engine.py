import hashlib
import json
import random
import time
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple

import httpx


class InferenceCache:
    """In-memory Redis-compatible TTL cache for inference responses."""

    def __init__(self):
        self._store: Dict[str, Tuple[float, Dict[str, Any]]] = {}

    def _make_key(self, prompt: str, model: str) -> str:
        raw = f"{model}::{prompt.strip().lower()}"
        return hashlib.sha256(raw.encode("utf-8")).hexdigest()[:24]

    def get(self, prompt: str, model: str, ttl_seconds: int = 3600) -> Optional[Dict[str, Any]]:
        key = self._make_key(prompt, model)
        item = self._store.get(key)
        if not item:
            return None
        created_at, payload = item
        if time.time() - created_at > ttl_seconds:
            self._store.pop(key, None)
            return None
        return payload

    def set(self, prompt: str, model: str, payload: Dict[str, Any]):
        key = self._make_key(prompt, model)
        self._store[key] = (time.time(), payload)

    def clear(self) -> int:
        count = len(self._store)
        self._store.clear()
        return count

    @property
    def key_count(self) -> int:
        return len(self._store)


CACHE = InferenceCache()


def parse_ttl_seconds(ttl_str: str) -> int:
    mapping = {
        "15 min": 900,
        "30 min": 1800,
        "1 hour": 3600,
        "6 hours": 21600,
        "24 hours": 86400,
    }
    return mapping.get(ttl_str, 3600)


def generate_smart_response(prompt: str, model_name: str) -> str:
    """Produce a realistic, high-quality model-specific response when running locally without live keys."""
    p = prompt.strip()
    pl = p.lower()

    if "quantum" in pl:
        if "gpt" in model_name.lower():
            return (
                "Quantum computing uses the strange rules of quantum mechanics to process information in new ways. "
                "Instead of classical bits (0 or 1), quantum computers use qubits that exist in superposition—holding "
                "both states at once—and entanglement to explore massive solution spaces in parallel for cryptography, "
                "drug discovery, and optimization."
            )
        if "claude" in model_name.lower():
            return (
                "Quantum computing is a new type of computing that uses quantum bits (qubits) instead of traditional "
                "binary switches. By leveraging superposition and interference, a quantum processor evaluates many "
                "possibilities simultaneously, allowing specialized algorithms like Shor's and Grover's to solve "
                "certain mathematical problems exponentially faster than classical hardware."
            )
        if "gemini" in model_name.lower():
            return (
                "Quantum computing leverages quantum mechanics to solve problems more efficiently than classical computers. "
                "Qubits can represent combinations of 0 and 1 simultaneously through superposition, and when linked via "
                "entanglement, they enable breakthroughs in molecular simulation, logistics routing, and materials science."
            )
        return (
            "Quantum computing harnesses superposition and entanglement in qubits to accelerate complex optimization, "
            "simulation, and factoring tasks far beyond classical limits."
        )

    if "code" in pl or "python" in pl or "sql" in pl or "function" in pl or "bug" in pl:
        if "gpt" in model_name.lower():
            return (
                f"[{model_name}] Code Analysis & Optimization:\n"
                "1. Complexity: Reduce nested O(n²) loops to an O(n) hash map lookup.\n"
                "2. Safety: Validate input boundaries and parameterize all external queries.\n"
                "3. Reliability: Add structured retry logic with exponential backoff and typed return schemas."
            )
        if "claude" in model_name.lower():
            return (
                f"[{model_name}] Architectural Review:\n"
                "• Extract side effects from pure business logic for easier unit testing.\n"
                "• Use early returns to flatten conditional nesting and clarify edge-case handling.\n"
                "• Cache repeated deterministic reads behind a bounded TTL layer."
            )
        return (
            f"[{model_name}] Recommended Implementation Strategy:\n"
            "• Separate validation, routing, and persistence layers cleanly.\n"
            "• Prefer batched I/O and indexed queries to keep P95 latency under 400ms."
        )

    if "summar" in pl or "executive" in pl or "plan" in pl:
        return (
            f"[{model_name}] Executive Synthesis:\n"
            "• Core Objective: Streamline multi-model inference with deterministic cost and latency guardrails.\n"
            "• Primary Lever: Route low-complexity requests to fast, cost-efficient models while reserving flagship models for reasoning.\n"
            "• Expected Impact: 40%+ cost reduction and >87% cache hit rate at 99.9% availability."
        )

    # General contextual response
    snippet = p[:110] + ("..." if len(p) > 110 else "")
    if "gpt" in model_name.lower():
        return (
            f"GPT-4o processed your request regarding \"{snippet}\" using structured multi-step reasoning. "
            "Key takeaways: prioritize clear constraints, verify edge cases, and route production traffic with automated fallback protection."
        )
    if "claude" in model_name.lower():
        return (
            f"Claude 3.5 Sonnet analyzed \"{snippet}\" with high-context precision. "
            "Recommended approach: combine modular execution steps with verifiable policy checks and observable telemetry."
        )
    if "gemini" in model_name.lower():
        return (
            f"Gemini 1.5 Pro synthesized \"{snippet}\" across its 2M-token context architecture, delivering a low-latency, "
            "cost-efficient answer optimized for throughput and clarity."
        )
    return f"{model_name} completed inference for \"{snippet}\" with fast structured output and low token overhead."


async def try_live_provider(provider: str, api_key: str, model_id: str, prompt: str, timeout: int = 15) -> Optional[str]:
    """Optional live HTTP call if the user supplied a real API key in Settings -> Providers."""
    if not api_key or len(api_key) < 12 or "••••" in api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            if provider == "OpenAI":
                r = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {api_key}"},
                    json={"model": model_id, "messages": [{"role": "user", "content": prompt}], "max_tokens": 350},
                )
                if r.status_code == 200:
                    return r.json()["choices"][0]["message"]["content"]
            elif provider == "Anthropic":
                r = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={"x-api-key": api_key, "anthropic-version": "2023-06-01"},
                    json={"model": "claude-3-5-sonnet-20241022", "max_tokens": 350, "messages": [{"role": "user", "content": prompt}]},
                )
                if r.status_code == 200:
                    return r.json()["content"][0]["text"]
            elif provider == "Google":
                r = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key={api_key}",
                    json={"contents": [{"parts": [{"text": prompt}]}]},
                )
                if r.status_code == 200:
                    return r.json()["candidates"][0]["content"]["parts"][0]["text"]
    except Exception:
        return None
    return None


def select_routed_model(prompt: str, strategy: str, candidates: List[str]) -> str:
    """Smart routing engine decision based on policy strategy & prompt complexity."""
    if not candidates:
        return "gpt-4o"
    if "latency" in strategy.lower() or "performance" in strategy.lower():
        for pref in ["gemini-1.5-pro", "mistral-large", "gpt-4o"]:
            if pref in candidates:
                return pref
    elif "cost" in strategy.lower():
        if len(prompt) < 180:
            for pref in ["gemini-1.5-pro", "mistral-large", "gpt-4o"]:
                if pref in candidates:
                    return pref
    return candidates[0]


def format_latency(ms: int) -> str:
    if ms >= 1000:
        return f"{ms / 1000:.1f}s"
    return f"{ms}ms"


def now_hms() -> str:
    return datetime.now().strftime("%H:%M:%S")


def now_audit_time() -> str:
    return datetime.now().strftime("%b %d, %Y, %H:%M")
