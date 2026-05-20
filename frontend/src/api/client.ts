import type {
  Company,
  CostHistory,
  PipelineResult,
  PolicyRecord,
} from "../types";

async function parseError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const body = JSON.parse(text) as { detail?: unknown };
    const { detail } = body;
    if (typeof detail === "string" && detail.length > 0) return detail;
    if (Array.isArray(detail)) {
      const msgs = detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String((item as { msg: unknown }).msg);
          }
          return null;
        })
        .filter(Boolean);
      if (msgs.length > 0) return msgs.join("; ");
    }
  } catch {
    /* not JSON */
  }
  if (text.length > 0 && text.length < 300 && !text.startsWith("<")) return text;
  if (res.status === 503) return "Backend unavailable — start the API server on port 8000.";
  if (res.status >= 500) return "Server error — check backend logs or Supabase migrations.";
  return res.statusText || "Request failed";
}

export async function fetchCompanies(): Promise<Company[]> {
  const res = await fetch("/api/companies");
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<Company[]>;
}

export async function createCompany(name: string): Promise<Company> {
  const res = await fetch("/api/companies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<Company>;
}

export async function fetchPolicies(companyId: string): Promise<PolicyRecord[]> {
  const res = await fetch(`/api/companies/${companyId}/policies`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<PolicyRecord[]>;
}

/** Upload one or more PDFs as a single training run (combined for extraction). */
export async function uploadPolicies(
  companyId: string,
  files: File[]
): Promise<PolicyRecord> {
  if (files.length === 0) {
    throw new Error("Select at least one PDF");
  }
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  const res = await fetch(`/api/companies/${companyId}/policies`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<PolicyRecord>;
}

export async function fetchPolicy(policyId: string): Promise<PolicyRecord> {
  const res = await fetch(`/api/policies/${policyId}`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<PolicyRecord>;
}

export async function runPolicy(
  policyId: string,
  llmProvider: string
): Promise<{ job_id: string }> {
  const form = new FormData();
  form.append("llm_provider", llmProvider);
  const res = await fetch(`/api/policies/${policyId}/run`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<{ job_id: string }>;
}

export async function fetchJobResult(jobId: string): Promise<PipelineResult> {
  const res = await fetch(`/api/jobs/${jobId}/result`);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json() as Promise<PipelineResult>;
}

export async function fetchCostHistory(companyId: string): Promise<CostHistory> {
  const res = await fetch(`/api/companies/${companyId}/cost-history`);
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<CostHistory>;
}

export async function checkHealth(): Promise<{ ok: boolean; supabase: boolean }> {
  const res = await fetch("/api/health");
  if (!res.ok) return { ok: false, supabase: false };
  return res.json() as Promise<{ ok: boolean; supabase: boolean }>;
}
