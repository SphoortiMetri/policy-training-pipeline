from __future__ import annotations

import os
from functools import lru_cache

from supabase import Client, create_client


class SupabaseNotConfiguredError(RuntimeError):
    pass


def is_supabase_configured() -> bool:
    return bool(os.getenv("SUPABASE_URL") and os.getenv("SUPABASE_SERVICE_ROLE_KEY"))


def storage_bucket() -> str:
    return os.getenv("SUPABASE_STORAGE_BUCKET", "policy-pdfs")


@lru_cache(maxsize=1)
def get_supabase_client() -> Client:
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not url or not key:
        raise SupabaseNotConfiguredError(
            "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env"
        )
    return create_client(url, key)
