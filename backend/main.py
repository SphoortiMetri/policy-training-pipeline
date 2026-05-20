from __future__ import annotations

import asyncio
import json
import uuid
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from agents.llm import (
    _model_id_for,
    get_active_provider,
    list_providers,
    provider_label,
    reload_env,
    set_session_provider,
    use_provider,
)
from db.client import SupabaseNotConfiguredError, is_supabase_configured
from db.supabase_repo import get_repo
from pipeline import run_pipeline
from schemas import PipelineResult
from utils.pdf_parser import extract_text_from_pdf

jobs: dict[str, dict[str, Any]] = {}


class SetProviderRequest(BaseModel):
    provider: str = Field(..., description="groq | gemini | ollama | anthropic")


class CreateCompanyRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)


def _require_repo():
    if not is_supabase_configured():
        raise HTTPException(
            status_code=503,
            detail="Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
        )
    try:
        return get_repo()
    except SupabaseNotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


def _company_json(row) -> dict[str, str]:
    return {"id": row.id, "name": row.name, "createdAt": row.created_at}


def _policy_summary_json(summary) -> dict[str, Any]:
    return {
        "id": summary.id,
        "companyId": summary.company_id,
        "fileName": summary.file_name,
        "fileNames": summary.file_names or [summary.file_name],
        "documentCount": summary.document_count,
        "status": summary.status,
        "createdAt": summary.created_at,
        "lastRunCostUsd": summary.last_run_cost_usd,
        "lastRunTokens": summary.last_run_tokens,
        "completedAt": summary.completed_at,
        "llmModel": summary.llm_model,
    }


@asynccontextmanager
async def lifespan(_app: FastAPI):
    reload_env()
    yield


app = FastAPI(title="Policy-to-Training Pipeline", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    if isinstance(exc, HTTPException):
        detail = exc.detail
        if not isinstance(detail, str):
            detail = str(detail)
        return JSONResponse(status_code=exc.status_code, content={"detail": detail})
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc) or exc.__class__.__name__},
    )


def _format_sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@app.get("/api/health")
async def health() -> dict[str, Any]:
    reload_env()
    return {"ok": True, "supabase": is_supabase_configured()}


@app.get("/api/llm/providers")
async def get_llm_providers() -> dict[str, Any]:
    reload_env()
    current = get_active_provider()
    return {
        "current": current,
        "label": provider_label(current),
        "providers": [
            {
                "id": p.id,
                "label": p.label,
                "model": p.model,
                "configured": p.configured,
                "hint": p.hint,
            }
            for p in list_providers()
        ],
    }


@app.put("/api/llm/provider")
async def put_llm_provider(body: SetProviderRequest) -> dict[str, str]:
    reload_env()
    try:
        set_session_provider(body.provider)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    current = get_active_provider()
    return {"current": current, "label": provider_label(current)}


@app.get("/api/companies")
async def list_companies() -> list[dict[str, str]]:
    repo = _require_repo()
    return [_company_json(c) for c in repo.list_companies()]


@app.post("/api/companies")
async def create_company(body: CreateCompanyRequest) -> dict[str, str]:
    repo = _require_repo()
    return _company_json(repo.create_company(body.name))


@app.get("/api/companies/{company_id}/policies")
async def list_company_policies(company_id: str) -> list[dict[str, Any]]:
    repo = _require_repo()
    if not repo.get_company(company_id):
        raise HTTPException(status_code=404, detail="Company not found")
    return [_policy_summary_json(p) for p in repo.list_policies(company_id)]


@app.get("/api/companies/{company_id}/cost-history")
async def company_cost_history(company_id: str) -> dict[str, Any]:
    repo = _require_repo()
    if not repo.get_company(company_id):
        raise HTTPException(status_code=404, detail="Company not found")
    entries = repo.get_company_cost_history(company_id)
    total_cost = sum(e.total_cost_usd for e in entries if e.status == "done")
    total_tokens = sum(e.total_tokens for e in entries if e.status == "done")
    return {
        "companyId": company_id,
        "totalCostUsd": round(total_cost, 6),
        "totalTokens": total_tokens,
        "runs": [
            {
                "runId": e.run_id,
                "policyId": e.policy_id,
                "policyName": e.policy_name,
                "completedAt": e.completed_at,
                "llmProvider": e.llm_provider,
                "llmModel": e.llm_model,
                "totalInputTokens": e.total_input_tokens,
                "totalOutputTokens": e.total_output_tokens,
                "totalTokens": e.total_tokens,
                "totalCostUsd": e.total_cost_usd,
                "status": e.status,
            }
            for e in entries
        ],
    }


@app.post("/api/companies/{company_id}/policies")
async def upload_company_policies(
    company_id: str,
    files: list[UploadFile] = File(...),
) -> dict[str, Any]:
    if not files:
        raise HTTPException(status_code=400, detail="Upload at least one PDF file")

    repo = _require_repo()
    if not repo.get_company(company_id):
        raise HTTPException(status_code=404, detail="Company not found")

    pdf_files: list[tuple[str, bytes]] = []
    for upload in files:
        if not upload.filename or not upload.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="All uploads must be PDF files")
        pdf_bytes = await upload.read()
        try:
            policy_text = extract_text_from_pdf(pdf_bytes)
        except Exception as exc:
            raise HTTPException(
                status_code=400,
                detail=f"Failed to parse {upload.filename}: {exc}",
            ) from exc
        if not policy_text.strip():
            raise HTTPException(
                status_code=400,
                detail=f"PDF contained no extractable text: {upload.filename}",
            )
        pdf_files.append((upload.filename, pdf_bytes))

    try:
        policy = repo.create_policy_with_documents(company_id, pdf_files)
    except Exception as exc:
        detail = str(exc)
        if "policy_documents" in detail.lower():
            raise HTTPException(
                status_code=503,
                detail="Run supabase/migrations/002_policy_documents.sql to enable multi-PDF uploads.",
            ) from exc
        raise HTTPException(status_code=500, detail=detail) from exc

    doc_names = [name for name, _ in pdf_files]
    return {
        "id": policy.id,
        "companyId": policy.company_id,
        "fileName": policy.file_name,
        "fileNames": doc_names,
        "documentCount": len(doc_names),
        "status": policy.status,
        "createdAt": policy.created_at,
    }


@app.get("/api/policies/{policy_id}")
async def get_policy(policy_id: str) -> dict[str, Any]:
    repo = _require_repo()
    policy = repo.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    result = repo.get_latest_result(policy_id)
    documents = repo.list_policy_documents(policy_id)
    file_names = [d.file_name for d in documents] if documents else [policy.file_name]
    payload: dict[str, Any] = {
        "id": policy.id,
        "companyId": policy.company_id,
        "fileName": policy.file_name,
        "fileNames": file_names,
        "documentCount": len(file_names),
        "status": policy.status,
        "createdAt": policy.created_at,
    }
    if result:
        payload["result"] = result.model_dump()
    return payload


@app.post("/api/policies/{policy_id}/run")
async def run_policy_pipeline(
    policy_id: str,
    llm_provider: str | None = Form(default=None),
) -> dict[str, str]:
    reload_env()
    provider = llm_provider or get_active_provider()
    try:
        set_session_provider(provider)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    repo = _require_repo()
    policy = repo.get_policy(policy_id)
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    try:
        policy_text = repo.extract_policy_text(policy_id)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to read policy PDFs: {exc}") from exc

    if not policy_text.strip():
        raise HTTPException(status_code=400, detail="PDFs contained no extractable text")

    job_id = str(uuid.uuid4())
    model = _model_id_for(provider)
    run_id = repo.create_run(policy_id, job_id, provider, model)
    repo.update_policy_status(policy_id, "running")

    jobs[job_id] = {
        "policy_id": policy_id,
        "run_id": run_id,
        "policy_text": policy_text,
        "llm_provider": provider,
        "status": "queued",
        "events": [],
        "result": None,
        "error": None,
    }

    async def _run_job() -> None:
        job = jobs[job_id]

        def emit_status(stage: str, **extra: Any) -> None:
            payload = {"stage": stage, **extra}
            job["status"] = stage
            job["events"].append(payload)

        try:
            with use_provider(provider):
                result = await run_pipeline(policy_text, job_id, emit_status)
            job["result"] = result.model_dump()
            job["status"] = "done"
            repo.complete_run(run_id, result=result)
            repo.update_policy_status(policy_id, "complete")
        except Exception as exc:
            job["error"] = str(exc)
            job["status"] = "failed"
            job["events"].append({"stage": "failed", "error": str(exc)})
            repo.complete_run(run_id, error=str(exc))
            repo.update_policy_status(policy_id, "failed")

    asyncio.create_task(_run_job())
    return {
        "job_id": job_id,
        "policy_id": policy_id,
        "run_id": run_id,
        "llm_provider": provider,
        "llm_label": provider_label(provider),
    }


@app.get("/api/jobs/{job_id}/stream")
async def stream_job(job_id: str) -> StreamingResponse:
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        seen = 0
        while True:
            job = jobs[job_id]
            events = job["events"]
            while seen < len(events):
                yield _format_sse("status", events[seen])
                seen += 1
            if job["status"] in ("done", "failed"):
                payload: dict[str, Any] = {"status": job["status"]}
                if job["error"]:
                    payload["error"] = job["error"]
                yield _format_sse("complete", payload)
                break
            await asyncio.sleep(0.25)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@app.get("/api/jobs/{job_id}/result")
async def job_result(job_id: str) -> dict[str, Any]:
    if job_id not in jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    job = jobs[job_id]
    if job["error"]:
        raise HTTPException(status_code=500, detail=job["error"])
    if job["result"] is None:
        if is_supabase_configured():
            run_id = job.get("run_id")
            policy_id = job.get("policy_id")
            if run_id and policy_id:
                repo = get_repo()
                result = repo.get_latest_result(policy_id)
                if result:
                    return result.model_dump()
        raise HTTPException(status_code=202, detail="Job still running")
    return job["result"]
