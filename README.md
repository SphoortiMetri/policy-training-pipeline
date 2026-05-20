# TrainGen — Policy-to-Training Pipeline

Turn security policy PDFs into a library of short training modules with quizzes. **TrainGen** is the web UI; the FastAPI backend runs three AI agents in sequence (extract → modules → quizzes) with deterministic validators between stages.

## What you get

- **Training modules** — hook, key points, and scenario per policy behavior  
- **Quizzes** — multiple-choice questions grounded in each module  
- **Validation** — citation, linkage, and grounding checks (reported in the UI)  
- **Optional persistence** — companies, policies, PDFs, and run history in Supabase  

## Quick start (try samples — no setup)

Samples work **without** Supabase or API keys.

```bash
# Terminal 1 — backend (minimal; health + sample-friendly routes)
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**, then click **Breeze Pay**, **Apex Manufacturing**, or **Northfield Health** to open a pre-built library with modules and quizzes.

---

## How to use TrainGen

### 1. Home screen

| Area | What it does |
|------|----------------|
| **Sample cards** | Instant demo libraries (no upload, no database) |
| **Step 1 — Company** | Create or select a company workspace (required for your own PDFs) |
| **Step 2 — Policy PDFs** | Upload one or more PDFs (enabled after step 1) |
| **How it works** | Scrolls to the 3-step pipeline summary |

Use **Home** (top of page or sidebar) to return here anytime.

### 2. Your own policies (full flow)

1. **Create a company** — Click **Create company**, enter a name (e.g. `Acme Corp`), submit.  
2. **Upload PDFs** — On the upload screen, use **Browse** or drag PDFs into the drop zone (150k character limit combined).  
3. **Generate training** — Click **Generate training modules** when your upload is ready.  
4. **Watch progress** — Six pipeline steps with a progress indicator.  
5. **Review the library** — Module grid, open any module for the lesson + quiz, or expand **All quizzes** at the bottom.  

Pick the **AI model** in the sidebar (Groq, Gemini, Ollama, or Anthropic) before generating.

### 3. Library screen

- Filter modules by priority (All / High / Medium / Low).  
- **Take quiz →** on a card jumps to that module’s quiz section.  
- **All quizzes (N)** — expand to preview every question on one page.  
- **Export JSON** — download the full pipeline result.  

### 4. Sidebar

- **Home** — landing page  
- **Companies** — switch workspace; policies listed under each company  
- **+ Create a new company**  
- **View sample output** — shortcut to Breeze Pay demo  

---

## Full setup (save work + run real pipelines)

### Prerequisites

- Python 3.11+  
- Node.js 18+  
- An LLM API key ([Groq](https://console.groq.com/keys) free tier is easiest)  
- [Supabase](https://supabase.com) project (for uploads and persistence)  

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env`:

```bash
LLM_PROVIDER=groq
GROQ_API_KEY=your_key_here

SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_STORAGE_BUCKET=policy-pdfs
```

Start the API:

```bash
uvicorn main:app --reload --port 8000
```

Verify: `curl http://127.0.0.1:8000/api/health` → `{"ok":true,"supabase":true}`

### Supabase migrations

In the Supabase **SQL Editor**, run in order:

1. `supabase/migrations/001_initial.sql` — companies, policies, pipeline runs  
2. `supabase/migrations/002_policy_documents.sql` — multiple PDFs per training run  

In **Storage**, create a **private** bucket named `policy-pdfs` (or match `SUPABASE_STORAGE_BUCKET`).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** (proxies `/api` to port 8000).

---

## Architecture

```mermaid
flowchart LR
  PDF[Policy PDF] --> A1[Agent 1: Extractor]
  A1 --> V1[Validator: Citations]
  V1 --> A2[Agent 2: Module Generator]
  A2 --> V2[Validator: Linkage]
  V2 --> A3[Agent 3: Quiz Generator]
  A3 --> V3[Validator: Grounding]
  V3 --> OUT[Training Library]
```

Validators are deterministic (non-LLM). They surface warnings in the UI but do not block the pipeline.

---

## Development

### Backend tests

```bash
cd backend
pytest tests/ -v
```

### Manual pipeline scripts

```bash
cd backend
python scripts/manual_extract.py samples/sample_policy.txt
python scripts/manual_module.py samples/sample_policy.txt B-013
python scripts/manual_quiz.py samples/sample_policy.txt B-013
python scripts/run_pipeline.py samples/sample_policy.txt -o output/library.json
```

### Build frontend for production

```bash
cd frontend
npm run build
```

---

## Project layout

```
policy-training-pipeline/
├── backend/           # FastAPI, agents, validators, Supabase repo
├── frontend/          # React + Vite (TrainGen UI)
├── supabase/migrations/
└── README.md
```

---

## Known limitations (v1)

- Combined policy text over **150,000 characters** is rejected.  
- Large policies are slow (sequential LLM calls per behavior/module).  
- No end-user authentication (backend uses Supabase **service role** only).  
- Grounding validation uses keyword overlap, not a second LLM pass.  

## Troubleshooting

| Issue | Fix |
|-------|-----|
| **Internal Server Error** on upload | Run `002_policy_documents.sql`; check backend logs; ensure Supabase URL has no `/rest/v1/` suffix |
| Upload disabled | Create a company first (Step 1) |
| **Supabase not configured** | Fill `SUPABASE_*` in `backend/.env` and restart uvicorn |
| No quizzes on a module | Open the module and scroll below the lesson; use **All quizzes** on the library grid |
| Backend offline in UI | Run `uvicorn main:app --reload` on port 8000 |
