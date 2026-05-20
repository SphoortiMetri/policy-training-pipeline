#!/usr/bin/env python3
"""Manual test: extract → module → quizzes for one behavior."""

from __future__ import annotations

import argparse
import asyncio
import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv

load_dotenv(BACKEND_ROOT / ".env")

from agents.extractor import run_extractor  # noqa: E402
from agents.llm import provider_label, require_llm_credentials  # noqa: E402
from agents.module_generator import run_module_generator  # noqa: E402
from agents.quiz_generator import run_quiz_generator  # noqa: E402
from validator.grounding_validator import validate_grounding  # noqa: E402
from validator.linkage_validator import validate_linkage  # noqa: E402
from validator.report import aggregate_findings  # noqa: E402


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate module + quizzes for one behavior")
    parser.add_argument("policy_file", type=Path, help="Path to policy .txt file")
    parser.add_argument("behavior_id", help="Behavior id (e.g. B-013)")
    args = parser.parse_args()

    require_llm_credentials()

    policy_text = args.policy_file.read_text(encoding="utf-8")
    print(f"LLM: {provider_label()}", file=sys.stderr)

    print("Step 1/3: Extracting behaviors…", file=sys.stderr)
    behaviors = await run_extractor(policy_text)
    behavior = next((b for b in behaviors if b.id == args.behavior_id), None)
    if behavior is None:
        ids = ", ".join(b.id for b in behaviors)
        print(f"Error: {args.behavior_id} not found. Available: {ids}", file=sys.stderr)
        sys.exit(1)

    print(f"Step 2/3: Generating module for {behavior.id}…", file=sys.stderr)
    module = await run_module_generator(behavior)

    print(f"Step 3/3: Generating quizzes for {module.id}…", file=sys.stderr)
    quizzes = await run_quiz_generator(module)

    linkage = validate_linkage(behaviors=behaviors, modules=[module], quizzes=quizzes)
    grounding = validate_grounding(quizzes, [module])
    report = aggregate_findings(linkage + grounding)

    print(f"\n=== {module.title} ({module.duration_sec}s) ===\n")
    print(f"{module.hook}\n")
    for i, quiz in enumerate(quizzes, start=1):
        print(f"--- {quiz.id} ---")
        print(quiz.question)
        for j, option in enumerate(quiz.options):
            marker = "✓" if j == quiz.correct_index else " "
            print(f"  [{marker}] {option}")
        print(f"\nExplanation: {quiz.explanation}\n")

    print(
        f"Validation: {report.summary['errors']} errors, "
        f"{report.summary['warnings']} warnings",
        file=sys.stderr,
    )
    for finding in report.findings:
        print(f"  [{finding.severity}] {finding.item_id}: {finding.message}", file=sys.stderr)


if __name__ == "__main__":
    asyncio.run(main())
