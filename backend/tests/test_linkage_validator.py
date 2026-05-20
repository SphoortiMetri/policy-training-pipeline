from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from schemas import Behavior, Module, QuizQuestion
from validator.linkage_validator import validate_linkage


def _behavior(bid: str = "B-001") -> Behavior:
    return Behavior(
        id=bid,
        behavior="Lock workstation when leaving desk",
        source_quote="Employees must lock workstations when unattended.",
        source_section="§2.2",
        impact=4,
        frequency=5,
        ambiguity=2,
        priority_score=11,
    )


def _module(mid: str = "M-001", behavior_id: str = "B-001") -> Module:
    return Module(
        id=mid,
        behavior_id=behavior_id,
        title="Lock It",
        hook="A stolen laptop starts with an unlocked screen.",
        key_points=["Lock before you leave", "Even for coffee", "Screen locks help"],
        scenario="You step away; a colleague could access your session.",
        duration_sec=75,
        citation="§2.2",
    )


def _quiz(
    qid: str = "Q-001-1",
    module_id: str = "M-001",
    tests_behavior_id: str = "B-001",
) -> QuizQuestion:
    return QuizQuestion(
        id=qid,
        module_id=module_id,
        question="You are heading to a meeting. What should you do?",
        options=["Lock your workstation", "Leave it open", "Log out of email only", "Ask a neighbor to watch it"],
        correct_index=0,
        explanation="Lock your workstation before you leave so nobody can access your session.",
        tests_behavior_id=tests_behavior_id,
    )


def test_module_with_valid_behavior_id_has_no_linkage_errors():
    findings = validate_linkage(
        behaviors=[_behavior()],
        modules=[_module()],
    )
    assert findings == []


def test_module_with_missing_behavior_id_emits_error():
    findings = validate_linkage(
        behaviors=[_behavior()],
        modules=[_module(behavior_id="B-999")],
    )
    errors = [f for f in findings if f.severity == "error" and f.item_id == "M-001"]
    assert len(errors) == 1
    assert "behavior_id" in errors[0].message


def test_quiz_with_valid_references_has_no_linkage_errors():
    findings = validate_linkage(
        behaviors=[_behavior()],
        modules=[_module()],
        quizzes=[_quiz()],
    )
    assert findings == []


def test_quiz_with_bad_module_id_emits_error():
    findings = validate_linkage(
        behaviors=[_behavior()],
        modules=[_module()],
        quizzes=[_quiz(module_id="M-999")],
    )
    assert any(f.item_id == "Q-001-1" and "module_id" in f.message for f in findings)


def test_quiz_with_bad_behavior_id_emits_error():
    findings = validate_linkage(
        behaviors=[_behavior()],
        modules=[_module()],
        quizzes=[_quiz(tests_behavior_id="B-999")],
    )
    assert any(f.item_id == "Q-001-1" and "tests_behavior_id" in f.message for f in findings)
