from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from schemas import Module, QuizQuestion
from validator.grounding_validator import validate_grounding


def _module() -> Module:
    return Module(
        id="M-001",
        behavior_id="B-001",
        title="Lock It",
        hook="Unlocked workstations are an open door to data theft.",
        key_points=[
            "Lock before you leave your desk",
            "Use Windows+L or the lock menu",
            "Auto-lock should be under five minutes",
        ],
        scenario="You grab coffee and forget to lock; a visitor uses your session.",
        duration_sec=75,
        citation="§2.2",
    )


def _quiz(explanation: str, module_id: str = "M-001") -> QuizQuestion:
    return QuizQuestion(
        id="Q-001-1",
        module_id=module_id,
        question="You are walking to a meeting. What is the best action?",
        options=["Lock your workstation", "Minimize windows", "Log out of chat", "Leave as-is"],
        correct_index=0,
        explanation=explanation,
        tests_behavior_id="B-001",
    )


def test_grounded_explanation_has_no_findings():
    findings = validate_grounding(
        [_quiz("Lock your workstation before you leave so your session stays protected.")],
        [_module()],
    )
    assert findings == []


def test_zero_overlap_emits_error():
    findings = validate_grounding(
        [_quiz("Quantum cryptography enables planetary federation logistics.")],
        [_module()],
    )
    errors = [f for f in findings if f.severity == "error"]
    assert len(errors) == 1
    assert errors[0].stage == "grounding"


def test_low_overlap_emits_warning():
    # One haystack word (lock) + several unrelated terms → low but non-zero overlap
    findings = validate_grounding(
        [
            _quiz(
                "Lock credentials must satisfy external audit standards and "
                "regulatory documentation requirements."
            )
        ],
        [_module()],
    )
    warnings = [f for f in findings if f.severity == "warning"]
    assert len(warnings) == 1
    assert "grounded" in warnings[0].message.lower()


def test_missing_module_skips_quiz():
    findings = validate_grounding([_quiz("Lock workstation before leaving.")], [])
    assert findings == []
