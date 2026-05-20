from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from schemas import (
    Behavior,
    Module,
    PipelineResult,
    QuizQuestion,
    UsageSummary,
    ValidationFinding,
    ValidationReport,
)


def test_pipeline_result_roundtrip_json():
    result = PipelineResult(
        behaviors=[
            Behavior(
                id="B-001",
                behavior="Lock screen",
                source_quote="Lock your screen",
                source_section="§1",
                impact=5,
                frequency=4,
                ambiguity=3,
                priority_score=12,
            )
        ],
        modules=[
            Module(
                id="M-001",
                behavior_id="B-001",
                title="Lock it",
                hook="Stay secure",
                key_points=["a", "b", "c"],
                scenario="You leave your desk",
                duration_sec=60,
                citation="§1",
            )
        ],
        quizzes=[
            QuizQuestion(
                id="Q-001-1",
                module_id="M-001",
                question="What do you do?",
                options=["A", "B", "C", "D"],
                correct_index=0,
                explanation="Lock it",
                tests_behavior_id="B-001",
            )
        ],
        validation=ValidationReport(
            findings=[
                ValidationFinding(
                    severity="warning",
                    stage="citation",
                    item_id="B-001",
                    message="test",
                    details=None,
                )
            ],
            summary={"errors": 0, "warnings": 1, "info": 0, "items_checked": 1},
        ),
        usage=UsageSummary(
            provider="gemini",
            model="gemini-3.1-flash-lite",
            total_input_tokens=100,
            total_output_tokens=50,
            total_tokens=150,
            total_cost_usd=0.0001,
            llm_calls=1,
        ),
    )
    data = result.model_dump()
    restored = PipelineResult.model_validate(data)
    assert restored.usage
    assert restored.usage.total_cost_usd == 0.0001
    assert len(restored.behaviors) == 1
