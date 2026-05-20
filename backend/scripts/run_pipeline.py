#!/usr/bin/env python3
"""Run the full pipeline on a policy .txt file and save JSON results."""

from __future__ import annotations

import argparse
import asyncio
import json
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv

load_dotenv(BACKEND_ROOT / ".env")

from agents.llm import provider_label, require_llm_credentials  # noqa: E402
from pipeline import run_pipeline  # noqa: E402


async def main() -> None:
    parser = argparse.ArgumentParser(description="Run full policy-to-training pipeline")
    parser.add_argument("policy_file", type=Path, help="Path to policy .txt file")
    parser.add_argument(
        "-o",
        "--output",
        type=Path,
        help="Write PipelineResult JSON here (default: stdout only summary)",
    )
    args = parser.parse_args()

    require_llm_credentials()
    policy_text = args.policy_file.read_text(encoding="utf-8")
    job_id = str(uuid.uuid4())

    print(f"LLM: {provider_label()}", file=sys.stderr)
    print(f"Policy: {len(policy_text):,} chars — this may take several minutes.\n", file=sys.stderr)

    def emit_status(stage: str, **extra: object) -> None:
        detail = f" ({extra['current']}/{extra['total']})" if "current" in extra else ""
        print(f"  → {stage}{detail}", file=sys.stderr)

    result = await run_pipeline(policy_text, job_id, emit_status)

    summary = result.validation.summary
    print(
        f"\nDone: {len(result.modules)} modules, {len(result.quizzes)} quiz questions",
        file=sys.stderr,
    )
    print(
        f"Validation: {summary['errors']} errors, {summary['warnings']} warnings",
        file=sys.stderr,
    )

    payload = result.model_dump()
    if args.output:
        args.output.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        print(f"Wrote {args.output}", file=sys.stderr)
    else:
        print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
