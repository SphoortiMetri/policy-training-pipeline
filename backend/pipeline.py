from __future__ import annotations

from typing import Any, Callable

from agents.extractor import run_extractor
from agents.module_generator import run_module_generator
from agents.quiz_generator import run_quiz_generator
from agents.usage import (
    UsageTracker,
    get_usage_tracker,
    new_usage_tracker,
    record_pipeline_step,
    set_usage_tracker,
)
from schemas import Module, PipelineResult, QuizQuestion, UsageSummary
from validator.citation_validator import validate_citations
from validator.grounding_validator import validate_grounding
from validator.linkage_validator import validate_linkage
from validator.report import aggregate_findings

EmitStatus = Callable[..., None]


def _usage_payload() -> dict[str, Any] | None:
    tracker = get_usage_tracker()
    return tracker.summary() if tracker else None


def _emit(emit_status: EmitStatus, stage: str, **extra: Any) -> None:
    usage = _usage_payload()
    if usage:
        extra["usage"] = usage
    emit_status(stage, **extra)


async def run_pipeline(
    policy_text: str,
    job_id: str,
    emit_status: EmitStatus,
    usage_tracker: UsageTracker | None = None,
) -> PipelineResult:
    tracker = usage_tracker or new_usage_tracker()
    set_usage_tracker(tracker)

    _emit(emit_status, "extracting")
    behaviors = await run_extractor(policy_text)

    _emit(emit_status, "validating_citations")
    record_pipeline_step("validating_citations", "Citation validation")
    citation_findings = validate_citations(behaviors, policy_text)

    _emit(emit_status, "generating_modules", total=len(behaviors))
    modules: list[Module] = []
    for index, behavior in enumerate(behaviors):
        _emit(emit_status, "generating_modules", current=index + 1, total=len(behaviors))
        modules.append(await run_module_generator(behavior, index=index, total=len(behaviors)))

    _emit(emit_status, "validating_linkage")
    record_pipeline_step("validating_linkage", "Linkage validation")
    linkage_findings_1 = validate_linkage(modules=modules, behaviors=behaviors)

    _emit(emit_status, "generating_quizzes", total=len(modules))
    quizzes: list[QuizQuestion] = []
    for index, module in enumerate(modules):
        _emit(emit_status, "generating_quizzes", current=index + 1, total=len(modules))
        quizzes.extend(await run_quiz_generator(module, index=index, total=len(modules)))

    _emit(emit_status, "validating_grounding")
    record_pipeline_step("validating_grounding", "Grounding validation")
    linkage_findings_2 = validate_linkage(
        quizzes=quizzes, modules=modules, behaviors=behaviors
    )
    grounding_findings = validate_grounding(quizzes, modules)

    report = aggregate_findings(
        citation_findings
        + linkage_findings_1
        + linkage_findings_2
        + grounding_findings
    )
    _emit(emit_status, "done")

    usage_dict = tracker.summary()
    return PipelineResult(
        behaviors=behaviors,
        modules=modules,
        quizzes=quizzes,
        validation=report,
        usage=UsageSummary.model_validate(usage_dict),
    )
