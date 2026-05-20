from __future__ import annotations

import json
import os
import sys
from contextlib import contextmanager
from contextvars import ContextVar
from dataclasses import dataclass
from pathlib import Path
from typing import Iterator
from urllib.error import URLError
from urllib.request import urlopen

from dotenv import load_dotenv

from agno.models.base import Model

BACKEND_ROOT = Path(__file__).resolve().parent.parent
ENV_FILE = BACKEND_ROOT / ".env"


def reload_env() -> None:
    """Load backend/.env regardless of process working directory."""
    load_dotenv(ENV_FILE, override=True)


reload_env()

# LLM_PROVIDER env default: groq | gemini | ollama | anthropic

VALID_PROVIDERS = frozenset({"groq", "gemini", "ollama", "anthropic"})

_provider_override: ContextVar[str | None] = ContextVar("llm_provider_override", default=None)
_session_provider: str | None = None


@dataclass(frozen=True)
class ProviderInfo:
    id: str
    label: str
    model: str
    configured: bool
    hint: str


def _env_provider() -> str:
    return os.getenv("LLM_PROVIDER", "groq").strip().lower()


def get_active_provider() -> str:
    override = _provider_override.get()
    if override:
        return override
    global _session_provider
    if _session_provider:
        return _session_provider
    return _env_provider()


def set_session_provider(provider: str) -> None:
    global _session_provider
    normalized = _normalize_provider(provider)
    _check_credentials(normalized)
    _session_provider = normalized


def _normalize_provider(provider: str) -> str:
    normalized = provider.strip().lower()
    if normalized not in VALID_PROVIDERS:
        raise ValueError(
            f"Unknown provider {provider!r}. Use groq, gemini, ollama, or anthropic."
        )
    return normalized


@contextmanager
def use_provider(provider: str) -> Iterator[None]:
    token = _provider_override.set(_normalize_provider(provider))
    try:
        yield
    finally:
        _provider_override.reset(token)


def _model_id_for(provider: str) -> str:
    if provider == "groq":
        return os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
    if provider == "gemini":
        return os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    if provider == "ollama":
        return os.getenv("OLLAMA_MODEL", "llama3.1")
    if provider == "anthropic":
        return os.getenv("ANTHROPIC_MODEL", "claude-sonnet-4-5")
    return provider


def get_model(provider: str | None = None) -> Model:
    p = _normalize_provider(provider or get_active_provider())

    if p == "groq":
        from agno.models.groq import Groq

        return Groq(id=_model_id_for(p))

    if p == "gemini":
        from agno.models.google import Gemini

        return Gemini(id=_model_id_for(p))

    if p == "ollama":
        from agno.models.ollama import Ollama

        return Ollama(id=_model_id_for(p))

    if p == "anthropic":
        from agno.models.anthropic import Claude

        return Claude(id=_model_id_for(p))

    raise ValueError(f"Unknown provider {p!r}")


def agent_extra_kwargs(provider: str | None = None) -> dict:
    """Groq needs JSON mode for reliable Pydantic output_schema."""
    p = _normalize_provider(provider or get_active_provider())
    if p == "groq":
        return {"use_json_mode": True}
    return {}


def provider_label(provider: str | None = None) -> str:
    p = _normalize_provider(provider or get_active_provider())
    return f"{p} ({_model_id_for(p)})"


def _google_api_key() -> str | None:
    return os.getenv("GOOGLE_API_KEY") or os.getenv("GEMINI_API_KEY")


def _is_configured(provider: str) -> bool:
    if provider == "groq":
        return bool(os.getenv("GROQ_API_KEY"))
    if provider == "gemini":
        return bool(_google_api_key())
    if provider == "ollama":
        return _ollama_reachable() and _ollama_has_model(_model_id_for("ollama"))
    if provider == "anthropic":
        return bool(os.getenv("ANTHROPIC_API_KEY"))
    return False


def _ollama_host() -> str:
    return os.getenv("OLLAMA_HOST", "http://127.0.0.1:11434").rstrip("/")


def list_ollama_models() -> list[str]:
    try:
        with urlopen(f"{_ollama_host()}/api/tags", timeout=2) as resp:
            data = json.loads(resp.read().decode())
            return [m["name"] for m in data.get("models", [])]
    except (URLError, OSError, TimeoutError, json.JSONDecodeError, KeyError):
        return []


def _ollama_reachable() -> bool:
    try:
        with urlopen(f"{_ollama_host()}/api/tags", timeout=2) as resp:
            return resp.status == 200
    except (URLError, OSError, TimeoutError):
        return False


def _ollama_has_model(model_id: str) -> bool:
    installed = list_ollama_models()
    if model_id in installed:
        return True
    return any(name == model_id or name.startswith(f"{model_id}:") for name in installed)


def _ollama_hint() -> str:
    model = _model_id_for("ollama")
    if not _ollama_reachable():
        return "Run: ollama serve"
    if _ollama_has_model(model):
        return "Ready"
    installed = list_ollama_models()
    if installed:
        return (
            f"Model {model!r} not pulled. Run: ollama pull {model} "
            f"— or set OLLAMA_MODEL in .env to: {', '.join(installed)}"
        )
    return f"Run: ollama pull {model}"


def _hint_for(provider: str) -> str:
    if provider == "groq":
        return "Set GROQ_API_KEY in backend/.env"
    if provider == "gemini":
        return "Set GOOGLE_API_KEY (or GEMINI_API_KEY) in backend/.env, then restart backend"
    if provider == "ollama":
        return _ollama_hint()
    if provider == "anthropic":
        return "Set ANTHROPIC_API_KEY in backend/.env"
    return ""


def list_providers() -> list[ProviderInfo]:
    return [
        ProviderInfo(
            id=p,
            label=p.capitalize(),
            model=_model_id_for(p),
            configured=_is_configured(p),
            hint=_hint_for(p),
        )
        for p in ("groq", "ollama", "gemini", "anthropic")
    ]


def _check_credentials(provider: str) -> None:
    if not _is_configured(provider):
        raise ValueError(
            f"{provider.capitalize()} is not ready. {_hint_for(provider)}"
        )


def require_llm_credentials(provider: str | None = None) -> None:
    p = _normalize_provider(provider or get_active_provider())

    if p == "groq":
        if os.getenv("GROQ_API_KEY"):
            return
        _exit_missing(
            "GROQ_API_KEY",
            "Get a free key at https://console.groq.com/keys",
        )

    if p == "gemini":
        if _google_api_key():
            return
        _exit_missing(
            "GOOGLE_API_KEY",
            "Get a free key at https://aistudio.google.com/apikey",
        )

    if p == "ollama":
        if _is_configured("ollama"):
            return
        print(f"Error: Ollama is not ready. {_ollama_hint()}\n", file=sys.stderr)
        sys.exit(1)

    if p == "anthropic":
        if os.getenv("ANTHROPIC_API_KEY"):
            return
        _exit_missing(
            "ANTHROPIC_API_KEY",
            "https://console.anthropic.com/ (paid after trial credits)",
        )

    print(f"Error: unknown LLM_PROVIDER={p!r}\n", file=sys.stderr)
    sys.exit(1)


def _exit_missing(var: str, help_url: str) -> None:
    print(f"Error: {var} is not set.\n", file=sys.stderr)
    print(f"  Add {var}=... to backend/.env", file=sys.stderr)
    print(f"  {help_url}\n", file=sys.stderr)
    print("  Or use free local Ollama: LLM_PROVIDER=ollama (see README)\n", file=sys.stderr)
    sys.exit(1)
