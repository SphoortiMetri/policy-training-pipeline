from __future__ import annotations

from schemas import Behavior, Module, QuizQuestion, ValidationFinding


def validate_linkage(
    *,
    behaviors: list[Behavior] | None = None,
    modules: list[Module] | None = None,
    quizzes: list[QuizQuestion] | None = None,
) -> list[ValidationFinding]:
    findings: list[ValidationFinding] = []
    behavior_ids = {b.id for b in behaviors} if behaviors else set()
    module_ids = {m.id for m in modules} if modules else set()

    if modules and behaviors is not None:
        for module in modules:
            if module.behavior_id not in behavior_ids:
                findings.append(
                    ValidationFinding(
                        severity="error",
                        stage="linkage",
                        item_id=module.id,
                        message="behavior_id does not reference a known behavior",
                        details=module.behavior_id,
                    )
                )

    if quizzes:
        for quiz in quizzes:
            if modules is not None and quiz.module_id not in module_ids:
                findings.append(
                    ValidationFinding(
                        severity="error",
                        stage="linkage",
                        item_id=quiz.id,
                        message="module_id does not reference a known module",
                        details=quiz.module_id,
                    )
                )
            if behaviors is not None and quiz.tests_behavior_id not in behavior_ids:
                findings.append(
                    ValidationFinding(
                        severity="error",
                        stage="linkage",
                        item_id=quiz.id,
                        message="tests_behavior_id does not reference a known behavior",
                        details=quiz.tests_behavior_id,
                    )
                )

    return findings
