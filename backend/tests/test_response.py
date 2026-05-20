from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from agents.response import format_llm_failure, require_output


def test_rate_limit_message():
    raw = '{"error":{"message":"Rate limit reached","code":"rate_limit_exceeded"}}'
    msg = format_llm_failure(raw, "Behavior extraction")
    assert "rate limit" in msg.lower()
    assert "gemini" in msg.lower()


def test_require_output_passes():
    assert require_output({"a": 1}, dict, "test") == {"a": 1}


def test_require_output_string_raises_friendly():
    try:
        require_output("rate limit exceeded", dict, "Behavior extraction")
    except ValueError as exc:
        assert "rate limit" in str(exc).lower()
    else:
        raise AssertionError("expected ValueError")
