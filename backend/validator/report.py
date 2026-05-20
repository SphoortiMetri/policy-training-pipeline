from __future__ import annotations

from schemas import ValidationFinding, ValidationReport

_SEVERITY_ORDER = {"error": 0, "warning": 1, "info": 2}


def aggregate_findings(findings: list[ValidationFinding]) -> ValidationReport:
    errors = sum(1 for f in findings if f.severity == "error")
    warnings = sum(1 for f in findings if f.severity == "warning")
    info = sum(1 for f in findings if f.severity == "info")

    sorted_findings = sorted(
        findings,
        key=lambda f: (_SEVERITY_ORDER.get(f.severity, 99), f.stage, f.item_id),
    )

    return ValidationReport(
        findings=sorted_findings,
        summary={
            "errors": errors,
            "warnings": warnings,
            "info": info,
            "items_checked": len(findings),
        },
    )
