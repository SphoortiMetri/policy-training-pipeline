-- Policy Training Pipeline — initial schema

create extension if not exists "pgcrypto";

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table policies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies (id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'complete', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table pipeline_runs (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null references policies (id) on delete cascade,
  job_id text not null,
  llm_provider text not null,
  llm_model text not null,
  status text not null default 'running'
    check (status in ('running', 'done', 'failed')),
  error text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  total_input_tokens int not null default 0,
  total_output_tokens int not null default 0,
  total_cost_usd numeric(12, 6) not null default 0,
  llm_calls int not null default 0,
  result jsonb
);

create index idx_policies_company_id on policies (company_id);
create index idx_pipeline_runs_policy_id on pipeline_runs (policy_id);
create index idx_pipeline_runs_completed_at on pipeline_runs (completed_at desc nulls last);

create or replace view company_cost_summary as
select
  c.id as company_id,
  c.name as company_name,
  count(pr.id) filter (where pr.status = 'done') as completed_runs,
  coalesce(sum(pr.total_cost_usd) filter (where pr.status = 'done'), 0) as total_cost_usd,
  coalesce(sum(pr.total_input_tokens + pr.total_output_tokens) filter (where pr.status = 'done'), 0) as total_tokens
from companies c
left join policies p on p.company_id = c.id
left join pipeline_runs pr on pr.policy_id = p.id
group by c.id, c.name;
