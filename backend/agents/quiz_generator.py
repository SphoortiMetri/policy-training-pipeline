from __future__ import annotations

from functools import lru_cache

from agno.agent import Agent

from agents.llm import agent_extra_kwargs, get_active_provider, get_model
from agents.response import require_output
from agents.usage import record_llm_call
from prompts.quiz_prompt import QUIZ_SYSTEM_PROMPT
from schemas import Module, QuizQuestion, QuizzesOutput


@lru_cache(maxsize=8)
def _quiz_agent(provider: str) -> Agent:
    return Agent(
        name="Quiz Generator",
        model=get_model(provider),
        instructions=QUIZ_SYSTEM_PROMPT,
        output_schema=QuizzesOutput,
        markdown=False,
        **agent_extra_kwargs(provider),
    )


def _module_message(module: Module) -> str:
    key_points = "\n".join(f"  - {p}" for p in module.key_points)
    return (
        f"Module id: {module.id}\n"
        f"Behavior id: {module.behavior_id}\n"
        f"Title: {module.title}\n"
        f"Hook: {module.hook}\n"
        f"Key points:\n{key_points}\n"
        f"Scenario: {module.scenario}\n"
        f"Duration (sec): {module.duration_sec}\n"
    )


def _normalize_quizzes(questions: list[QuizQuestion], module: Module) -> list[QuizQuestion]:
    base = module.id.replace("M-", "")
    normalized: list[QuizQuestion] = []
    for index, question in enumerate(questions, start=1):
        if len(question.options) != 4:
            raise ValueError(f"Question {question.id} must have exactly 4 options")
        if not 0 <= question.correct_index <= 3:
            raise ValueError(f"Question {question.id} correct_index must be 0–3")
        normalized.append(
            question.model_copy(
                update={
                    "id": f"Q-{base}-{index}",
                    "module_id": module.id,
                    "tests_behavior_id": module.behavior_id,
                }
            )
        )
    return normalized


async def run_quiz_generator(
    module: Module, *, index: int = 0, total: int = 1
) -> list[QuizQuestion]:
    label = f"Quiz {index + 1}/{total} ({module.id})"
    response = await _quiz_agent(get_active_provider()).arun(_module_message(module))
    record_llm_call(f"quiz_{module.id}", label, response)
    content = require_output(response.content, QuizzesOutput, "Quiz generation")
    if not 2 <= len(content.questions) <= 3:
        raise ValueError(f"Expected 2–3 questions, got {len(content.questions)}")
    return _normalize_quizzes(content.questions, module)
