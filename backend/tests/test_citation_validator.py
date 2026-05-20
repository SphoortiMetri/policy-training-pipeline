from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from schemas import Behavior
from validator.citation_validator import (
    normalize_text,
    quote_found_in_policy,
    validate_citations,
)


def _behavior(
    behavior_id: str = "B-001",
    quote: str = "Employees must lock workstations when unattended.",
    section: str = "§4.2.1",
) -> Behavior:
    return Behavior(
        id=behavior_id,
        behavior="Lock workstation when leaving desk",
        source_quote=quote,
        source_section=section,
        impact=4,
        frequency=5,
        ambiguity=2,
        priority_score=11,
    )


def test_normalize_text_collapses_whitespace():
    assert normalize_text("  foo   bar\n\tbaz  ") == "foo bar baz"


def test_quote_found_emits_info_finding():
    policy = "Section 4.2.1\nEmployees must lock workstations when unattended."
    findings = validate_citations([_behavior()], policy)
    info = [f for f in findings if f.severity == "info" and "verified" in f.message.lower()]
    assert len(info) == 1
    assert info[0].item_id == "B-001"
    assert info[0].stage == "citation"


def test_quote_not_found_emits_error():
    policy = "Employees must use strong passwords at all times."
    findings = validate_citations(
        [_behavior(quote="Employees must lock workstations when unattended.")],
        policy,
    )
    errors = [f for f in findings if f.severity == "error" and f.message == "Quote not found in source"]
    assert len(errors) == 1
    assert errors[0].details is not None


def test_empty_section_emits_error():
    policy = "Employees must lock workstations when unattended."
    findings = validate_citations([_behavior(section="")], policy)
    section_errors = [
        f for f in findings if f.severity == "error" and f.message == "Source section is empty"
    ]
    assert len(section_errors) == 1


def test_unrecognized_section_format_emits_warning():
    policy = "Employees must lock workstations when unattended."
    findings = validate_citations([_behavior(section="Chapter Four")], policy)
    warnings = [f for f in findings if f.severity == "warning" and "format" in f.message.lower()]
    assert len(warnings) == 1


def test_section_with_title_is_accepted():
    policy = "Employees must lock workstations when unattended."
    findings = validate_citations([_behavior(section="§2.2 Workstation Security")], policy)
    format_warnings = [
        f for f in findings if f.severity == "warning" and "format" in f.message.lower()
    ]
    assert len(format_warnings) == 0


def test_letter_outline_section_is_accepted():
    policy = "Employees must lock workstations when unattended."
    sections = [
        "A.1 Site Access",
        "B.1 Account Security",
        "B.4 Email and Phishing",
        "B.2 Workstation Security",
    ]
    for section in sections:
        findings = validate_citations([_behavior(section=section)], policy)
        warnings = [f for f in findings if f.severity == "warning" and "format" in f.message.lower()]
        assert len(warnings) == 0, section


def test_numeric_outline_section_is_accepted():
    policy = "Employees must lock workstations when unattended."
    findings = validate_citations([_behavior(section="1.4.3 International Travel")], policy)
    warnings = [f for f in findings if f.severity == "warning" and "format" in f.message.lower()]
    assert len(warnings) == 0


def test_chapter_section_is_accepted():
    policy = "Employees must lock workstations when unattended."
    findings = validate_citations([_behavior(section="2. Incident Reporting")], policy)
    warnings = [f for f in findings if f.severity == "warning" and "format" in f.message.lower()]
    assert len(warnings) == 0


def test_truncated_quote_with_ellipsis_matches_prefix():
    policy = (
        "Multi-factor authentication, using the company-issued token or the "
        "Apex Authenticator mobile app, is required for all remote access."
    )
    quote = (
        "Multi-factor authentication, using the company-issued token or the "
        "Apex Authenticator mobile app, is..."
    )
    assert quote_found_in_policy(quote, policy)
    findings = validate_citations([_behavior(quote=quote)], policy)
    errors = [f for f in findings if f.message == "Quote not found in source"]
    assert len(errors) == 0


def test_smart_quotes_normalize_for_match():
    policy = 'Employees must use "strong passwords" at all times.'
    quote = "Employees must use \u201cstrong passwords\u201d at all times."
    assert quote_found_in_policy(quote, policy)
