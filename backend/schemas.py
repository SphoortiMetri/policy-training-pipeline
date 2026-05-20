from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class Behavior(BaseModel):
    id: str  # e.g. "B-001"
    behavior: str  # imperative form: "Lock workstation when leaving desk"
    source_quote: str  # exact text from policy
    source_section: str  # e.g. "§4.2.1" or "Section 3.3"
    impact: int = Field(ge=1, le=5)
    frequency: int = Field(ge=1, le=5)
    ambiguity: int = Field(ge=1, le=5)
    priority_score: int  # computed: impact + frequency + ambiguity

    @classmethod
    def compute_priority_score(cls, impact: int, frequency: int, ambiguity: int) -> int:
        return impact + frequency + ambiguity


class BehaviorsOutput(BaseModel):
    """Agno output_schema for Agent 1 (extractor)."""

    behaviors: list[Behavior] = Field(
        description="15-40 ranked behaviors; B-001 is highest priority_score"
    )


class Module(BaseModel):
    id: str  # e.g. "M-001"
    behavior_id: str
    title: str
    hook: str  # 1-2 sentence opener
    key_points: list[str] = Field(min_length=3, max_length=3)
    scenario: str  # short story example
    duration_sec: int = Field(ge=60, le=90)
    citation: str  # source_section from Behavior


class QuizQuestion(BaseModel):
    id: str  # e.g. "Q-001-1"
    module_id: str
    question: str
    options: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: str
    tests_behavior_id: str


class QuizzesOutput(BaseModel):
    """Agno output_schema for Agent 3 (quiz generator)."""

    questions: list[QuizQuestion] = Field(
        min_length=2,
        max_length=3,
        description="2–3 scenario-based multiple-choice questions for the module",
    )


class ValidationFinding(BaseModel):
    severity: Literal["error", "warning", "info"]
    stage: Literal["citation", "linkage", "grounding"]
    item_id: str  # e.g. "B-007" or "Q-003-2"
    message: str
    details: str | None = None


class ValidationReport(BaseModel):
    findings: list[ValidationFinding]
    summary: dict[str, int]  # {"errors": 0, "warnings": 3, "info": 12, "items_checked": 87}


class StepUsageRecord(BaseModel):
    step_id: str
    label: str
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    cost_usd: float = 0.0
    model: str | None = None
    provider: str | None = None
    llm_call: bool = False


class UsageSummary(BaseModel):
    provider: str
    model: str
    pricing_tier: str = "paid_standard"
    pricing_note: str = ""
    steps: list[StepUsageRecord] = Field(default_factory=list)
    total_input_tokens: int = 0
    total_output_tokens: int = 0
    total_tokens: int = 0
    total_cost_usd: float = 0.0
    llm_calls: int = 0


class PipelineResult(BaseModel):
    behaviors: list[Behavior]
    modules: list[Module]
    quizzes: list[QuizQuestion]
    validation: ValidationReport
    usage: UsageSummary | None = None
