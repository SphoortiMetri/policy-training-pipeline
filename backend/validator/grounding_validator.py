from __future__ import annotations

import re

from schemas import Module, QuizQuestion, ValidationFinding

_STOPWORDS = frozenset(
    """
    a an the and or but if then else when at by for with about against between
    into through during before after above below to from up down in out on off over
    under again further once here there all each few more most other some such no
    nor not only own same so than too very can will just don should now of is are
    was were be been being have has had do does did doing would could should may
    might must shall it its they them their we you your he she his her this that
    these those as because while until although though since unless whether both
    either neither nor via per also within without across amid among throughout
    """.split()
)

_TOKEN_RE = re.compile(r"[a-zA-Z]{3,}")


def _content_words(text: str) -> set[str]:
    return {
        token.lower()
        for token in _TOKEN_RE.findall(text)
        if token.lower() not in _STOPWORDS
    }


def _module_haystack(module: Module) -> str:
    return " ".join([module.hook, *module.key_points, module.scenario])


def _overlap_ratio(explanation: str, haystack: str) -> float:
    explanation_words = _content_words(explanation)
    if not explanation_words:
        return 1.0
    haystack_words = _content_words(haystack)
    matched = sum(1 for word in explanation_words if word in haystack_words)
    return matched / len(explanation_words)


def validate_grounding(
    quizzes: list[QuizQuestion], modules: list[Module]
) -> list[ValidationFinding]:
    findings: list[ValidationFinding] = []
    modules_by_id = {m.id: m for m in modules}

    for quiz in quizzes:
        module = modules_by_id.get(quiz.module_id)
        if module is None:
            continue

        ratio = _overlap_ratio(quiz.explanation, _module_haystack(module))
        if ratio == 0.0:
            findings.append(
                ValidationFinding(
                    severity="error",
                    stage="grounding",
                    item_id=quiz.id,
                    message="Quiz explanation has no keyword overlap with module content",
                    details=f"overlap={ratio:.0%}",
                )
            )
        elif ratio < 0.30:
            findings.append(
                ValidationFinding(
                    severity="warning",
                    stage="grounding",
                    item_id=quiz.id,
                    message="Quiz explanation may not be grounded in module content",
                    details=f"overlap={ratio:.0%}",
                )
            )

    return findings
