from __future__ import annotations

import re

from schemas import Behavior, ValidationFinding

# Outline refs: §3.1, A.1 Site Access, 1.4.3 Title, 2. Incident Reporting
_OUTLINE_REF = r"(?:\d+(?:\.\d+)+|[A-Z]\.\d+(?:\.\d+)*)"
SECTION_PATTERN = re.compile(
    r"^(?:"
    r"§\s*\d+(?:\.\d+)*(?:\s+.+)?"
    r"|Section\s+\d+(?:\.\d+)*(?:\s+.+)?"
    r"|Part\s+[IVXLC\d]+(?:\s*[-—:]\s*.+)?"
    r"|" + _OUTLINE_REF + r"(?:\s+.+)?"
    r"|\d+\.\s+.+"
    r")$",
    re.IGNORECASE,
)

_MIN_PREFIX_MATCH_LEN = 40


def normalize_text(text: str) -> str:
    return " ".join(text.split()).strip()


def normalize_for_match(text: str) -> str:
    """Collapse whitespace and normalize common PDF / LLM punctuation differences."""
    text = normalize_text(text)
    for old, new in (
        ("\u201c", '"'),
        ("\u201d", '"'),
        ("\u2018", "'"),
        ("\u2019", "'"),
        ("\u2013", "-"),
        ("\u2014", "-"),
        ("\u00a0", " "),
        ("\u2026", "..."),
        ("\u00ad", ""),  # soft hyphen
    ):
        text = text.replace(old, new)
    return text


def quote_found_in_policy(quote: str, policy_text: str) -> bool:
    q = normalize_for_match(quote)
    p = normalize_for_match(policy_text)
    if not q:
        return False
    if q in p:
        return True
    for suffix in ("...", "…"):
        if q.endswith(suffix):
            prefix = q[: -len(suffix)].rstrip(" .,;:")
            if len(prefix) >= _MIN_PREFIX_MATCH_LEN and prefix in p:
                return True
    return False


def validate_citations(behaviors: list[Behavior], policy_text: str) -> list[ValidationFinding]:
    findings: list[ValidationFinding] = []
    for behavior in behaviors:
        quote = behavior.source_quote.strip()
        if quote and quote_found_in_policy(quote, policy_text):
            findings.append(
                ValidationFinding(
                    severity="info",
                    stage="citation",
                    item_id=behavior.id,
                    message="Quote verified in source policy",
                    details=None,
                )
            )
        else:
            preview = behavior.source_quote[:100]
            if len(behavior.source_quote) > 100:
                preview += "…"
            findings.append(
                ValidationFinding(
                    severity="error",
                    stage="citation",
                    item_id=behavior.id,
                    message="Quote not found in source",
                    details=preview,
                )
            )

        section = behavior.source_section.strip()
        if not section:
            findings.append(
                ValidationFinding(
                    severity="error",
                    stage="citation",
                    item_id=behavior.id,
                    message="Source section is empty",
                    details=None,
                )
            )
        elif not SECTION_PATTERN.match(section):
            findings.append(
                ValidationFinding(
                    severity="warning",
                    stage="citation",
                    item_id=behavior.id,
                    message="Source section format not recognized",
                    details=section,
                )
            )

    return findings
