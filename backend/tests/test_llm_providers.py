from __future__ import annotations

import sys
from pathlib import Path
from unittest.mock import patch

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from agents.llm import (  # noqa: E402
    VALID_PROVIDERS,
    _normalize_provider,
    list_providers,
    set_session_provider,
)


def test_normalize_provider():
    assert _normalize_provider("Groq") == "groq"
    assert _normalize_provider("ollama") == "ollama"


def test_list_providers_includes_all():
    ids = {p.id for p in list_providers()}
    assert ids == VALID_PROVIDERS


def test_set_session_provider_groq_with_key():
    with patch.dict("os.environ", {"GROQ_API_KEY": "test-key"}, clear=False):
        set_session_provider("groq")
        from agents.llm import get_active_provider

        assert get_active_provider() == "groq"
