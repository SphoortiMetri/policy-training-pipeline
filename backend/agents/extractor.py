from __future__ import annotations

from functools import lru_cache

from agno.agent import Agent

from agents.llm import agent_extra_kwargs, get_active_provider, get_model
from agents.response import require_output
from agents.usage import record_llm_call
from prompts.extractor_prompt import EXTRACTOR_SYSTEM_PROMPT
from schemas import Behavior, BehaviorsOutput

MAX_POLICY_CHARS = 150_000


@lru_cache(maxsize=8)
def _extractor_agent(provider: str) -> Agent:
    return Agent(
        name="Behavior Extractor",
        model=get_model(provider),
        instructions=EXTRACTOR_SYSTEM_PROMPT,
        output_schema=BehaviorsOutput,
        markdown=False,
        **agent_extra_kwargs(provider),
    )


def _normalize_behaviors(behaviors: list[Behavior]) -> list[Behavior]:
    normalized: list[Behavior] = []
    for behavior in behaviors:
        expected = Behavior.compute_priority_score(
            behavior.impact, behavior.frequency, behavior.ambiguity
        )
        if behavior.priority_score != expected:
            behavior = behavior.model_copy(update={"priority_score": expected})
        normalized.append(behavior)
    return normalized


async def run_extractor(policy_text: str) -> list[Behavior]:
    if len(policy_text) > MAX_POLICY_CHARS:
        raise ValueError(
            f"Policy text is {len(policy_text):,} characters; v1 supports at most "
            f"{MAX_POLICY_CHARS:,}. Try a shorter document or split the policy."
        )

    response = await _extractor_agent(get_active_provider()).arun(f"Policy:\n\n{policy_text}")
    record_llm_call("extracting", "Behavior extraction", response)
    content = require_output(response.content, BehaviorsOutput, "Behavior extraction")
    return _normalize_behaviors(content.behaviors)
