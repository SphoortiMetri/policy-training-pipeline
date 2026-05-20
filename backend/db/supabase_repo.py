from __future__ import annotations

import uuid
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any

from db.client import get_supabase_client, storage_bucket
from db.models import (
    CompanyRow,
    CostHistoryEntry,
    PolicyDocumentRow,
    PolicyRow,
    PolicySummary,
    PipelineRunRow,
)
from schemas import PipelineResult
from utils.pdf_parser import combine_policy_documents, extract_text_from_pdf


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _row_company(data: dict[str, Any]) -> CompanyRow:
    return CompanyRow(
        id=data["id"],
        name=data["name"],
        created_at=data["created_at"],
    )


def _row_policy(data: dict[str, Any]) -> PolicyRow:
    return PolicyRow(
        id=data["id"],
        company_id=data["company_id"],
        file_name=data["file_name"],
        storage_path=data["storage_path"],
        status=data["status"],
        created_at=data["created_at"],
        updated_at=data["updated_at"],
    )


def _row_document(data: dict[str, Any]) -> PolicyDocumentRow:
    return PolicyDocumentRow(
        id=data["id"],
        policy_id=data["policy_id"],
        file_name=data["file_name"],
        storage_path=data["storage_path"],
        sort_order=int(data.get("sort_order") or 0),
        created_at=data["created_at"],
    )


def _policy_display_name(file_names: list[str]) -> str:
    if len(file_names) == 1:
        return file_names[0]
    if len(file_names) <= 3:
        return " + ".join(file_names)
    return f"{len(file_names)} documents ({file_names[0]} + {len(file_names) - 1} more)"


class SupabaseRepo:
    def __init__(self) -> None:
        self._client = get_supabase_client()
        self._bucket = storage_bucket()

    def create_company(self, name: str) -> CompanyRow:
        result = (
            self._client.table("companies")
            .insert({"name": name})
            .execute()
        )
        return _row_company(result.data[0])

    def list_companies(self) -> list[CompanyRow]:
        result = (
            self._client.table("companies")
            .select("*")
            .order("created_at", desc=True)
            .execute()
        )
        return [_row_company(row) for row in result.data]

    def get_company(self, company_id: str) -> CompanyRow | None:
        result = (
            self._client.table("companies")
            .select("*")
            .eq("id", company_id)
            .maybe_single()
            .execute()
        )
        if not result.data:
            return None
        return _row_company(result.data)

    def create_policy(
        self, company_id: str, file_name: str, pdf_bytes: bytes
    ) -> PolicyRow:
        policy_id = str(uuid.uuid4())
        storage_path = f"{company_id}/{policy_id}/{file_name}"
        self._client.storage.from_(self._bucket).upload(
            storage_path,
            pdf_bytes,
            {"content-type": "application/pdf", "upsert": "true"},
        )
        now = _now_iso()
        result = (
            self._client.table("policies")
            .insert(
                {
                    "id": policy_id,
                    "company_id": company_id,
                    "file_name": file_name,
                    "storage_path": storage_path,
                    "status": "pending",
                    "created_at": now,
                    "updated_at": now,
                }
            )
            .execute()
        )
        return _row_policy(result.data[0])

    def create_policy_with_documents(
        self, company_id: str, files: list[tuple[str, bytes]]
    ) -> PolicyRow:
        if not files:
            raise ValueError("At least one PDF is required")

        policy_id = str(uuid.uuid4())
        now = _now_iso()
        file_names = [name for name, _ in files]
        display_name = _policy_display_name(file_names)
        primary_path = f"{company_id}/{policy_id}/{file_names[0]}"

        doc_payloads: list[dict[str, Any]] = []
        for index, (file_name, pdf_bytes) in enumerate(files):
            storage_path = f"{company_id}/{policy_id}/{file_name}"
            self._client.storage.from_(self._bucket).upload(
                storage_path,
                pdf_bytes,
                {"content-type": "application/pdf", "upsert": "true"},
            )
            doc_payloads.append(
                {
                    "policy_id": policy_id,
                    "file_name": file_name,
                    "storage_path": storage_path,
                    "sort_order": index,
                    "created_at": now,
                }
            )

        result = (
            self._client.table("policies")
            .insert(
                {
                    "id": policy_id,
                    "company_id": company_id,
                    "file_name": display_name,
                    "storage_path": primary_path,
                    "status": "pending",
                    "created_at": now,
                    "updated_at": now,
                }
            )
            .execute()
        )

        if doc_payloads:
            try:
                self._client.table("policy_documents").insert(doc_payloads).execute()
            except Exception as exc:
                if len(files) > 1:
                    raise ValueError(
                        "Run supabase/migrations/002_policy_documents.sql "
                        "to enable multi-PDF uploads."
                    ) from exc
                # Single PDF: policies.storage_path is enough without policy_documents row.

        return _row_policy(result.data[0])

    def list_policy_documents(self, policy_id: str) -> list[PolicyDocumentRow]:
        try:
            result = (
                self._client.table("policy_documents")
                .select("*")
                .eq("policy_id", policy_id)
                .order("sort_order")
                .execute()
            )
        except Exception:
            return []
        return [_row_document(row) for row in result.data]

    def extract_policy_text(self, policy_id: str) -> str:
        documents = self.list_policy_documents(policy_id)
        if documents:
            sections: list[tuple[str, str]] = []
            for doc in documents:
                pdf_bytes = self.download_policy_pdf(doc.storage_path)
                sections.append((doc.file_name, extract_text_from_pdf(pdf_bytes)))
            return combine_policy_documents(sections)

        policy = self.get_policy(policy_id)
        if not policy:
            raise ValueError("Policy not found")
        pdf_bytes = self.download_policy_pdf(policy.storage_path)
        return extract_text_from_pdf(pdf_bytes)

    def download_policy_pdf(self, storage_path: str) -> bytes:
        return self._client.storage.from_(self._bucket).download(storage_path)

    def _documents_by_policy(self, policy_ids: list[str]) -> dict[str, list[str]]:
        if not policy_ids:
            return {}
        try:
            result = (
                self._client.table("policy_documents")
                .select("policy_id, file_name, sort_order")
                .in_("policy_id", policy_ids)
                .order("sort_order")
                .execute()
            )
        except Exception:
            return {}
        grouped: dict[str, list[str]] = {}
        for row in result.data:
            grouped.setdefault(row["policy_id"], []).append(row["file_name"])
        return grouped

    def list_policies(self, company_id: str) -> list[PolicySummary]:
        policies_result = (
            self._client.table("policies")
            .select("*")
            .eq("company_id", company_id)
            .order("created_at", desc=True)
            .execute()
        )
        policy_ids = [p["id"] for p in policies_result.data]
        docs_by_policy = self._documents_by_policy(policy_ids)

        summaries: list[PolicySummary] = []
        for policy in policies_result.data:
            run_result = (
                self._client.table("pipeline_runs")
                .select(
                    "completed_at, total_cost_usd, total_input_tokens, "
                    "total_output_tokens, llm_model, status"
                )
                .eq("policy_id", policy["id"])
                .order("completed_at", desc=True)
                .limit(1)
                .execute()
            )
            last_run = run_result.data[0] if run_result.data else None
            tokens = None
            cost = None
            completed_at = None
            llm_model = None
            if last_run and last_run.get("status") == "done":
                cost = float(last_run.get("total_cost_usd") or 0)
                tokens = (last_run.get("total_input_tokens") or 0) + (
                    last_run.get("total_output_tokens") or 0
                )
                completed_at = last_run.get("completed_at")
                llm_model = last_run.get("llm_model")
            doc_names = docs_by_policy.get(policy["id"]) or [policy["file_name"]]
            summaries.append(
                PolicySummary(
                    id=policy["id"],
                    company_id=policy["company_id"],
                    file_name=policy["file_name"],
                    status=policy["status"],
                    created_at=policy["created_at"],
                    file_names=doc_names,
                    document_count=len(doc_names),
                    last_run_cost_usd=cost,
                    last_run_tokens=tokens,
                    completed_at=completed_at,
                    llm_model=llm_model,
                )
            )
        return summaries

    def get_policy(self, policy_id: str) -> PolicyRow | None:
        result = (
            self._client.table("policies")
            .select("*")
            .eq("id", policy_id)
            .maybe_single()
            .execute()
        )
        if not result.data:
            return None
        return _row_policy(result.data)

    def update_policy_status(self, policy_id: str, status: str) -> None:
        self._client.table("policies").update(
            {"status": status, "updated_at": _now_iso()}
        ).eq("id", policy_id).execute()

    def create_run(
        self,
        policy_id: str,
        job_id: str,
        llm_provider: str,
        llm_model: str,
    ) -> str:
        result = (
            self._client.table("pipeline_runs")
            .insert(
                {
                    "policy_id": policy_id,
                    "job_id": job_id,
                    "llm_provider": llm_provider,
                    "llm_model": llm_model,
                    "status": "running",
                }
            )
            .execute()
        )
        return result.data[0]["id"]

    def complete_run(
        self,
        run_id: str,
        *,
        result: PipelineResult | None = None,
        error: str | None = None,
    ) -> None:
        payload: dict[str, Any] = {
            "status": "failed" if error else "done",
            "completed_at": _now_iso(),
            "error": error,
        }
        if result is not None:
            usage = result.usage
            payload["result"] = result.model_dump()
            if usage:
                payload["total_input_tokens"] = usage.total_input_tokens
                payload["total_output_tokens"] = usage.total_output_tokens
                payload["total_cost_usd"] = usage.total_cost_usd
                payload["llm_calls"] = usage.llm_calls
        self._client.table("pipeline_runs").update(payload).eq("id", run_id).execute()

    def get_latest_run(self, policy_id: str) -> PipelineRunRow | None:
        result = (
            self._client.table("pipeline_runs")
            .select("*")
            .eq("policy_id", policy_id)
            .order("completed_at", desc=True)
            .limit(1)
            .execute()
        )
        if not result.data:
            return None
        row = result.data[0]
        return PipelineRunRow(
            id=row["id"],
            policy_id=row["policy_id"],
            job_id=row["job_id"],
            llm_provider=row["llm_provider"],
            llm_model=row["llm_model"],
            status=row["status"],
            error=row.get("error"),
            started_at=row["started_at"],
            completed_at=row.get("completed_at"),
            total_input_tokens=row.get("total_input_tokens") or 0,
            total_output_tokens=row.get("total_output_tokens") or 0,
            total_cost_usd=float(row.get("total_cost_usd") or 0),
            llm_calls=row.get("llm_calls") or 0,
            result=row.get("result"),
        )

    def get_latest_result(self, policy_id: str) -> PipelineResult | None:
        run = self.get_latest_run(policy_id)
        if not run or not run.result or run.status != "done":
            return None
        return PipelineResult.model_validate(run.result)

    def get_company_cost_history(self, company_id: str) -> list[CostHistoryEntry]:
        policies = (
            self._client.table("policies")
            .select("id, file_name")
            .eq("company_id", company_id)
            .execute()
        )
        policy_names = {p["id"]: p["file_name"] for p in policies.data}
        if not policy_names:
            return []

        runs = (
            self._client.table("pipeline_runs")
            .select("*")
            .in_("policy_id", list(policy_names.keys()))
            .order("completed_at", desc=True)
            .execute()
        )
        entries: list[CostHistoryEntry] = []
        for row in runs.data:
            policy_id = row["policy_id"]
            entries.append(
                CostHistoryEntry(
                    run_id=row["id"],
                    policy_id=policy_id,
                    policy_name=policy_names.get(policy_id, "Unknown"),
                    completed_at=row.get("completed_at") or row["started_at"],
                    llm_provider=row["llm_provider"],
                    llm_model=row["llm_model"],
                    total_input_tokens=row.get("total_input_tokens") or 0,
                    total_output_tokens=row.get("total_output_tokens") or 0,
                    total_tokens=(row.get("total_input_tokens") or 0)
                    + (row.get("total_output_tokens") or 0),
                    total_cost_usd=float(row.get("total_cost_usd") or 0),
                    status=row["status"],
                )
            )
        return entries


@lru_cache(maxsize=1)
def get_repo() -> SupabaseRepo:
    return SupabaseRepo()
