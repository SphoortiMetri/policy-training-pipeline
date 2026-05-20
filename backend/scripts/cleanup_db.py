#!/usr/bin/env python3
"""Delete all companies, policies, pipeline runs, and PDFs from Supabase."""

from __future__ import annotations

import sys
from pathlib import Path

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))
load_dotenv(BACKEND_ROOT / ".env")

from db.client import SupabaseNotConfiguredError, is_supabase_configured, storage_bucket  # noqa: E402
from db.supabase_repo import get_repo  # noqa: E402

# PostgREST requires a filter on delete; this matches all UUID rows.
_ALL = "00000000-0000-0000-0000-000000000000"


def _list_storage_paths(client, bucket: str, prefix: str = "") -> list[str]:
    paths: list[str] = []
    for item in client.storage.from_(bucket).list(prefix) or []:
        name = item.get("name") or ""
        if not name:
            continue
        full = f"{prefix}{name}"
        if item.get("id") is None:
            paths.extend(_list_storage_paths(client, bucket, f"{full}/"))
        else:
            paths.append(full)
    return paths


def main() -> None:
    if not is_supabase_configured():
        print("Supabase not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.")
        sys.exit(1)

    try:
        repo = get_repo()
    except SupabaseNotConfiguredError as exc:
        print(exc)
        sys.exit(1)

    client = repo._client
    bucket = storage_bucket()

    policies = client.table("policies").select("storage_path").execute()
    paths = [row["storage_path"] for row in policies.data if row.get("storage_path")]
    if paths:
        client.storage.from_(bucket).remove(paths)
        print(f"Removed {len(paths)} PDF(s) from storage.")

    # Remove any leftover objects under the bucket (e.g. orphaned uploads).
    leftover = _list_storage_paths(client, bucket)
    if leftover:
        client.storage.from_(bucket).remove(leftover)
        print(f"Removed {len(leftover)} leftover storage object(s).")

    runs = client.table("pipeline_runs").delete().neq("id", _ALL).execute()
    policies_del = client.table("policies").delete().neq("id", _ALL).execute()
    companies = client.table("companies").delete().neq("id", _ALL).execute()

    n_runs = len(runs.data or [])
    n_policies = len(policies_del.data or [])
    n_companies = len(companies.data or [])
    print(
        f"Deleted {n_companies} companies, {n_policies} policies, {n_runs} pipeline runs."
    )
    print("Database is empty.")


if __name__ == "__main__":
    main()
