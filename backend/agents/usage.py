from __future__ import annotations

from contextvars import ContextVar
from dataclasses import dataclass, field

from agno.run.agent import RunOutput

from agents.llm import get_active_provider, provider_label

# Paid tier, Standard — per 1M tokens (USD)
# https://ai.google.dev/gemini-api/docs/pricing#gemini-3.1-flash-lite
GEMINI_31_FLASH_LITE_STANDARD = {
    "input_per_million": 0.25,
    "output_per_million": 1.50,
}

# Fallback rates for other models (approximate; extend as needed)
MODEL_PRICING: dict[str, dict[str, float]] = {
    "gemini-3.1-flash-lite": GEMINI_31_FLASH_LITE_STANDARD,
    "gemini-3.1-flash-lite-preview": GEMINI_31_FLASH_LITE_STANDARD,
    "gemini-2.0-flash": {"input_per_million": 0.10, "output_per_million": 0.40},
    "gemini-2.5-flash-lite": {"input_per_million": 0.10, "output_per_million": 0.40},
    "llama-3.3-70b-versatile": {"input_per_million": 0.59, "output_per_million": 0.79},
    "claude-sonnet-4-5": {"input_per_million": 3.00, "output_per_million": 15.00},
}

OLLAMA_COST = {"input_per_million": 0.0, "output_per_million": 0.0}


@dataclass
class StepUsage:
    step_id: str
    label: str
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    cost_usd: float = 0.0
    model: str | None = None
    provider: str | None = None
    llm_call: bool = False

    def to_dict(self) -> dict:
        return {
            "step_id": self.step_id,
            "label": self.label,
            "input_tokens": self.input_tokens,
            "output_tokens": self.output_tokens,
            "total_tokens": self.total_tokens,
            "cost_usd": round(self.cost_usd, 6),
            "model": self.model,
            "provider": self.provider,
            "llm_call": self.llm_call,
        }


@dataclass
class UsageTracker:
    provider: str
    model: str
    pricing_tier: str = "paid_standard"
    steps: list[StepUsage] = field(default_factory=list)

    def record_llm_call(self, step_id: str, label: str, response: RunOutput) -> StepUsage:
        input_tokens, output_tokens, model_id = _tokens_from_response(response)
        total_tokens = input_tokens + output_tokens
        cost = estimate_cost_usd(model_id or self.model, input_tokens, output_tokens)
        step = StepUsage(
            step_id=step_id,
            label=label,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            total_tokens=total_tokens,
            cost_usd=cost,
            model=model_id or self.model,
            provider=self.provider,
            llm_call=True,
        )
        self.steps.append(step)
        return step

    def record_step(self, step_id: str, label: str, *, llm_call: bool = False) -> StepUsage:
        step = StepUsage(
            step_id=step_id,
            label=label,
            provider=self.provider,
            model=self.model if llm_call else None,
            llm_call=llm_call,
        )
        self.steps.append(step)
        return step

    def summary(self) -> dict:
        total_in = sum(s.input_tokens for s in self.steps)
        total_out = sum(s.output_tokens for s in self.steps)
        total_cost = sum(s.cost_usd for s in self.steps)
        pricing = _pricing_for_model(self.model)
        return {
            "provider": self.provider,
            "model": self.model,
            "pricing_tier": self.pricing_tier,
            "pricing_note": (
                f"Est. cost uses Gemini 3.1 Flash-Lite paid Standard rates "
                f"(${pricing['input_per_million']}/1M in, "
                f"${pricing['output_per_million']}/1M out). Free tier = $0."
            ),
            "steps": [s.to_dict() for s in self.steps],
            "total_input_tokens": total_in,
            "total_output_tokens": total_out,
            "total_tokens": total_in + total_out,
            "total_cost_usd": round(total_cost, 6),
            "llm_calls": sum(1 for s in self.steps if s.llm_call),
        }


_tracker_ctx: ContextVar[UsageTracker | None] = ContextVar("usage_tracker", default=None)


def set_usage_tracker(tracker: UsageTracker | None) -> None:
    _tracker_ctx.set(tracker)


def get_usage_tracker() -> UsageTracker | None:
    return _tracker_ctx.get()


def new_usage_tracker() -> UsageTracker:
    from agents.llm import _model_id_for

    provider = get_active_provider()
    return UsageTracker(provider=provider, model=_model_id_for(provider))


def record_llm_call(step_id: str, label: str, response: RunOutput) -> None:
    tracker = get_usage_tracker()
    if tracker:
        tracker.record_llm_call(step_id, label, response)


def record_pipeline_step(step_id: str, label: str) -> None:
    tracker = get_usage_tracker()
    if tracker:
        tracker.record_step(step_id, label, llm_call=False)


def _tokens_from_response(response: RunOutput) -> tuple[int, int, str | None]:
    metrics = response.metrics
    if metrics is None:
        return 0, 0, None
    model_id: str | None = None
    if metrics.details and "model" in metrics.details:
        models = metrics.details["model"]
        if models:
            model_id = getattr(models[0], "id", None) or None
    input_tokens = metrics.input_tokens or 0
    output_tokens = metrics.output_tokens or 0
    return input_tokens, output_tokens, model_id


def _normalize_model_key(model_id: str) -> str:
    return model_id.strip().lower()


def _pricing_for_model(model_id: str) -> dict[str, float]:
    key = _normalize_model_key(model_id)
    if key in MODEL_PRICING:
        return MODEL_PRICING[key]
    for known, rates in MODEL_PRICING.items():
        if key.startswith(known) or known in key:
            return rates
    provider = get_active_provider()
    if provider == "ollama":
        return OLLAMA_COST
    return GEMINI_31_FLASH_LITE_STANDARD


def estimate_cost_usd(model_id: str, input_tokens: int, output_tokens: int) -> float:
    rates = _pricing_for_model(model_id)
    input_cost = (input_tokens / 1_000_000) * rates["input_per_million"]
    output_cost = (output_tokens / 1_000_000) * rates["output_per_million"]
    return input_cost + output_cost
