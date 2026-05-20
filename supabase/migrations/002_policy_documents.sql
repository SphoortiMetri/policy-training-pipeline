-- Multiple PDFs per training run (policy bundle)

create table policy_documents (
  id uuid primary key default gen_random_uuid(),
  policy_id uuid not null references policies (id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index idx_policy_documents_policy_id on policy_documents (policy_id);
