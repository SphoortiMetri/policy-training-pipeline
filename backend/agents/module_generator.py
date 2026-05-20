from __future__ import annotations

from functools import lru_cache

from agno.agent import Agent

from agents.llm import agent_extra_kwargs, get_active_provider, get_model
from agents.response import require_output
from agents.usage import record_llm_call
from prompts.module_prompt import MODULE_SYSTEM_PROMPT
from schemas import Behavior, Module


@lru_cache(maxsize=8)
def _module_agent(provider: str) -> Agent:
    return Agent(
        name="Module Generator",
        model=get_model(provider),
        instructions=MODULE_SYSTEM_PROMPT,
        output_schema=Module,
        markdown=False,
        **agent_extra_kwargs(provider),
    )


def _behavior_message(behavior: Behavior) -> str:
    return (
        f"Behavior id: {behavior.id}\n"
        f"Behavior: {behavior.behavior}\n"
        f"Source quote: {behavior.source_quote}\n"
        f"Source section: {behavior.source_section}\n"
        f"Priority score: {behavior.priority_score}\n"
    )


def _normalize_module(module: Module, behavior: Behavior) -> Module:
    expected_id = behavior.id.replace("B-", "M-", 1)
    duration = max(60, min(90, module.duration_sec))
    return module.model_copy(
        update={
            "id": expected_id,
            "behavior_id": behavior.id,
            "citation": behavior.source_section,
            "duration_sec": duration,
        }
    )


async def run_module_generator(
    behavior: Behavior, *, index: int = 0, total: int = 1
) -> Module:
    label = f"Module {index + 1}/{total} ({behavior.id})"
    response = await _module_agent(get_active_provider()).arun(_behavior_message(behavior))
    record_llm_call(f"module_{behavior.id}", label, response)
    content = require_output(response.content, Module, "Module generation")
    if len(content.key_points) != 3:
        raise ValueError(f"Module must have exactly 3 key_points, got {len(content.key_points)}")
    return _normalize_module(content, behavior)
