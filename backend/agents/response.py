from __future__ import annotations

from typing import TypeVar

T = TypeVar("T")


def require_output(content: object, expected_type: type[T], context: str) -> T:
    """Raise a clear error when the LLM did not return structured output."""
    if isinstance(content, expected_type):
        return content
    if isinstance(content, str):
        raise ValueError(format_llm_failure(content, context))
    raise ValueError(
        f"{context}: expected {expected_type.__name__}, got {type(content).__name__}"
    )


def format_llm_failure(raw: str, context: str) -> str:
    text = raw.strip().lower()

    if "rate_limit" in text or "rate limit" in text:
        return (
            "AI provider rate limit reached (Groq free tier daily token cap). "
            "Wait about 15–20 minutes and try again, or switch provider: set "
            "LLM_PROVIDER=gemini and GOOGLE_API_KEY in backend/.env."
        )

    if "invalid_api_key" in text or "401" in raw:
        return (
            "Invalid or missing API key. Check GROQ_API_KEY (or your LLM_PROVIDER) "
            "in backend/.env."
        )

    if "not found" in text and ("model" in text or "404" in raw):
        from agents.llm import _model_id_for, list_ollama_models

        model = _model_id_for("ollama")
        installed = list_ollama_models()
        if installed:
            return (
                f"Ollama model {model!r} is not installed. Run: ollama pull {model} "
                f"— or set OLLAMA_MODEL in backend/.env to: {', '.join(installed)}"
            )
        return f"Ollama model not found. Run: ollama pull {model}"

    snippet = raw.strip()
    if len(snippet) > 300:
        snippet = snippet[:300] + "…"
    return f"{context} failed: {snippet}"
