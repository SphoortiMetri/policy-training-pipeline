from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from agents.usage import estimate_cost_usd, UsageTracker


def test_gemini_flash_lite_cost():
    # 1M in @ $0.25 + 1M out @ $1.50 = $1.75
    cost = estimate_cost_usd("gemini-3.1-flash-lite", 1_000_000, 1_000_000)
    assert abs(cost - 1.75) < 0.001


def test_usage_tracker_totals():
    tracker = UsageTracker(provider="gemini", model="gemini-3.1-flash-lite")
    tracker.record_step("validating_citations", "Citation validation")
    summary = tracker.summary()
    assert summary["total_input_tokens"] == 0
    assert summary["total_cost_usd"] == 0.0
    assert len(summary["steps"]) == 1
