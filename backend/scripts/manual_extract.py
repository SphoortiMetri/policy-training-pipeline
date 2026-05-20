#!/usr/bin/env python3
"""Manual test: run Agent 1 (extractor) + citation validator on policy text."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from pathlib import Path

# Run from backend/: python scripts/manual_extract.py sample.txt
BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv

load_dotenv(BACKEND_ROOT / ".env")

from agents.extractor import run_extractor  # noqa: E402
from agents.llm import provider_label, require_llm_credentials  # noqa: E402
from validator.citation_validator import validate_citations  # noqa: E402
from validator.report import aggregate_findings  # noqa: E402


async def main() -> None:
    parser = argparse.ArgumentParser(description="Run behavior extractor + citation validation")
    parser.add_argument(
        "policy_file",
        type=Path,
        help="Path to a .txt policy file (paste PDF text here for v1 manual tests)",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Print full JSON output instead of a human summary",
    )
    args = parser.parse_args()

    require_llm_credentials()

    policy_text = args.policy_file.read_text(encoding="utf-8")
    print(f"LLM: {provider_label()}", file=sys.stderr)
    print(f"Policy length: {len(policy_text):,} characters\n", file=sys.stderr)

    behaviors = await run_extractor(policy_text)
    findings = validate_citations(behaviors, policy_text)
    report = aggregate_findings(findings)

    if args.json:
        print(
            json.dumps(
                {
                    "behaviors": [b.model_dump() for b in behaviors],
                    "validation": report.model_dump(),
                },
                indent=2,
            )
        )
        return

    print(f"Extracted {len(behaviors)} behaviors:\n")
    for b in behaviors:
        print(f"  {b.id} [{b.priority_score}] {b.behavior}")
        print(f"    § {b.source_section}")
        print(f"    \"{b.source_quote[:80]}{'…' if len(b.source_quote) > 80 else ''}\"\n")

    print(
        f"Validation: {report.summary['errors']} errors, "
        f"{report.summary['warnings']} warnings, "
        f"{report.summary['info']} info\n"
    )
    for f in report.findings:
        if f.severity != "info":
            print(f"  [{f.severity.upper()}] {f.item_id}: {f.message}")
            if f.details:
                print(f"    {f.details}")


if __name__ == "__main__":
    asyncio.run(main())
