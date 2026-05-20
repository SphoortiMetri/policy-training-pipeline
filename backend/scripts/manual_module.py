#!/usr/bin/env python3
"""Manual test: run Agent 2 (module generator) for one behavior."""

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
from validator.linkage_validator import validate_linkage  # noqa: E402
from validator.report import aggregate_findings  # noqa: E402


async def main() -> None:
    parser = argparse.ArgumentParser(description="Generate one training module for a behavior")
    parser.add_argument("policy_file", type=Path, help="Path to policy .txt file")
    parser.add_argument("behavior_id", help="Behavior id to turn into a module (e.g. B-013)")
    args = parser.parse_args()

    require_llm_credentials()

    policy_text = args.policy_file.read_text(encoding="utf-8")
    print(f"LLM: {provider_label()}", file=sys.stderr)
    print(f"Extracting behaviors from {args.policy_file.name}…", file=sys.stderr)
    behaviors = await run_extractor(policy_text)

    behavior = next((b for b in behaviors if b.id == args.behavior_id), None)
    if behavior is None:
        print(f"Error: {args.behavior_id} not found. Available: {', '.join(b.id for b in behaviors)}", file=sys.stderr)
        sys.exit(1)

    print(f"Generating module for {behavior.id}: {behavior.behavior}\n", file=sys.stderr)
    module = await run_module_generator(behavior)

    findings = validate_linkage(behaviors=behaviors, modules=[module])
    report = aggregate_findings(findings)

    print(f"Module {module.id} ({module.duration_sec}s): {module.title}\n")
    print(f"Hook: {module.hook}\n")
    print("Key points:")
    for point in module.key_points:
        print(f"  • {point}")
    print(f"\nScenario:\n{module.scenario}\n")
    print(f"Citation: {module.citation}")
    print(f"\nLinkage validation: {report.summary['errors']} errors", file=sys.stderr)


if __name__ == "__main__":
    asyncio.run(main())
