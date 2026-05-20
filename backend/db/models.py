from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any


@dataclass
class CompanyRow:
    id: str
    name: str
    created_at: str


@dataclass
class PolicyRow:
    id: str
    company_id: str
    file_name: str
    storage_path: str
    status: str
    created_at: str
    updated_at: str


@dataclass
class PolicyDocumentRow:
    id: str
    policy_id: str
    file_name: str
    storage_path: str
    sort_order: int
    created_at: str


@dataclass
class PolicySummary:
    id: str
    company_id: str
    file_name: str
    status: str
    created_at: str
    file_names: list[str] | None = None
    document_count: int = 1
    last_run_cost_usd: float | None = None
    last_run_tokens: int | None = None
    completed_at: str | None = None
    llm_model: str | None = None


@dataclass
class PipelineRunRow:
    id: str
    policy_id: str
    job_id: str
    llm_provider: str
    llm_model: str
    status: str
    error: str | None
    started_at: str
    completed_at: str | None
    total_input_tokens: int
    total_output_tokens: int
    total_cost_usd: float
    llm_calls: int
    result: dict[str, Any] | None


@dataclass
class CostHistoryEntry:
    run_id: str
    policy_id: str
    policy_name: str
    completed_at: str
    llm_provider: str
    llm_model: str
    total_input_tokens: int
    total_output_tokens: int
    total_tokens: int
    total_cost_usd: float
    status: str
