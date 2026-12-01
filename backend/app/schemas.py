from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ChatCompletionRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=4000)
    models: List[str] = Field(default_factory=lambda: ["gpt-4o", "claude-3.5-sonnet", "gemini-1.5-pro"])
    policy_id: Optional[str] = None
    use_cache: bool = True
    temperature: float = 0.7
    max_tokens: int = 512


class RoutingPolicyCreate(BaseModel):
    name: str
    description: str
    strategy: str = "Cost-Aware Routing"
    conditions: List[str] = Field(default_factory=list)
    priority_order: List[str] = Field(default_factory=lambda: ["GPT-4o (Low Cost)", "Claude 3.5 Sonnet", "Gemini 1.5 Pro"])
    enabled: bool = True


class RoutingPolicyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    strategy: Optional[str] = None
    conditions: Optional[List[str]] = None
    priority_order: Optional[List[str]] = None
    enabled: Optional[bool] = None


class BenchmarkRequest(BaseModel):
    test_type: str = "Concurrent Load"
    users: int = 1000
    duration: str = "5 min"
    models: List[str] = Field(default_factory=lambda: ["gpt-4o", "claude-3.5-sonnet", "gemini-1.5-pro"])


class EvaluationRequest(BaseModel):
    models: List[str] = Field(default_factory=lambda: ["gpt-4o", "claude-3.5-sonnet", "gemini-1.5-pro"])
    task: str = "Summarization"


class ProviderUpdate(BaseModel):
    enabled: Optional[bool] = None
    api_key: Optional[str] = None
    endpoint: Optional[str] = None


class ProviderCreate(BaseModel):
    name: str
    models_summary: str
    api_key: Optional[str] = ""


class ModelCreate(BaseModel):
    name: str
    provider: str
    badges: List[str] = Field(default_factory=lambda: ["Custom", "Fast"])
    context_window: str = "128K context"
    cost_per_1k: float = 0.002
    enabled: bool = True


class ModelUpdate(BaseModel):
    enabled: Optional[bool] = None


class PromptCreate(BaseModel):
    name: str
    description: str
    content: str
    category: str = "General"
    scope: str = "My Prompts"


class PromptUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    category: Optional[str] = None
    scope: Optional[str] = None
    increment_use: Optional[bool] = None


class ApiKeyCreate(BaseModel):
    name: str
    description: str = "Scoped workspace API key"
    expires_days: Optional[int] = 365


class TeamInviteRequest(BaseModel):
    email: str
    role: str = "Developer"


class TeamRoleUpdate(BaseModel):
    role: str


class CacheSettingsUpdate(BaseModel):
    enabled: Optional[bool] = None
    default_ttl: Optional[str] = None
    max_memory: Optional[str] = None
    eviction_policy: Optional[str] = None


class RateLimitRuleCreate(BaseModel):
    endpoint: str
    limit_str: str
    window: str = "1 min"
    action: str = "Throttle"
    enabled: bool = True


class RateLimitRuleUpdate(BaseModel):
    endpoint: Optional[str] = None
    limit_str: Optional[str] = None
    window: Optional[str] = None
    action: Optional[str] = None
    enabled: Optional[bool] = None


class GlobalRateLimitsUpdate(BaseModel):
    requests_per_minute: int
    requests_per_hour: int
    concurrent_requests: int


class SettingsUpdate(BaseModel):
    instance_name: Optional[str] = None
    environment: Optional[str] = None
    default_routing_policy: Optional[str] = None
    default_routing_strategy: Optional[str] = None
    request_timeout: Optional[int] = None
    max_retries: Optional[int] = None
    rate_limit_rpm: Optional[int] = None
    notifications: Optional[Dict[str, Any]] = None
    integrations: Optional[Dict[str, Any]] = None


class SupportTicketCreate(BaseModel):
    subject: str
    email: str
    priority: str = "Normal"
    message: str


class AgentApprovalUpdate(BaseModel):
    approved_by: str
    risk_tier: str


class WorkflowCreate(BaseModel):
    name: str
    description: str
    category: str = "My Workflows"


class WorkflowUpdate(BaseModel):
    auto_retry: Optional[bool] = None
    fallback_enabled: Optional[bool] = None
    cache_results: Optional[bool] = None


class IntelligentRuleCreate(BaseModel):
    name: str
    description: str
    conditions: List[str] = Field(default_factory=lambda: ["cost_sensitive"])
    prefer_models: str = "GPT-3.5, Claude Haiku"
    fallback_model: str = "Gemini Flash"


class SemanticCacheUpdate(BaseModel):
    enabled: Optional[bool] = None
    auto_invalidation: Optional[bool] = None
    ttl_hours: Optional[int] = None


class CostStrategyUpdate(BaseModel):
    use_cheaper_models: bool
    enable_intelligent_caching: bool
    optimize_routing_rules: bool
    set_usage_limits: bool


class CommandApprovalUpdate(BaseModel):
    status: str
