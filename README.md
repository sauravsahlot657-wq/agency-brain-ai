# Agency Brain AI — Enterprise RAG Knowledge Workspace

An enterprise-grade Retrieval-Augmented Generation (RAG) knowledge workspace engineered specifically for digital and operational agencies, built to the exact specifications of:
- `Agency Brain AI - Research & Architecture.pdf`
- `Agency_Brain_AI_API_Backend_Spec.pdf`
- `Agency_Brain_AI_UI.pdf` (Option B: **Neo-Brutalist Bento / Technical Matrix**)

---

## 1. Monorepo Architecture

```text
agency-brain/
├── apps/
│   ├── web/                  # Next.js 14 (App Router) + Tailwind CSS + Jotai (Neo-Brutalist Bento UI)
│   ├── api/                  # Node.js + Express + TypeScript REST API (9 route groups + JWT/RBAC guards)
│   └── worker/               # Python FastAPI + LangChain + Qdrant Ingestion Worker (600 tok / 100 overlap)
├── packages/
│   └── shared-types/         # Shared TypeScript interfaces, RBAC matrix & telemetry types
├── supabase/
│   └── migrations/           # Postgres schema, full-text tsvector triggers, and RLS policies
├── docker-compose.yml        # Self-hosted Qdrant Vector Database (Port 6333 / 6334)
└── .env.example              # Environment configuration template
```

---

## 2. Quick Start Guide

### Step 1: Start Qdrant Vector Database (Docker)
```bash
docker compose up -d
```

### Step 2: Install Node Dependencies & Run Backend + Frontend
```bash
npm install
npm run dev:api   # Starts Express REST API on http://localhost:4000/api
npm run dev:web   # Starts Next.js Neo-Brutalist Bento UI on http://localhost:3000
```

### Step 3: Start Python LangChain Document Ingestion Worker
```bash
cd apps/worker
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

---

## 3. Core Implemented Capabilities

- **Tiled Split-Pane Command Shell**:
  - **Zone A**: Collapsible Left Explorer Rail (`64px` / `240px`) with live **RBAC Role Simulator** (`founder`, `manager`, `member`, `guest`).
  - **Zone B**: Omnipresent Top Command Bar (`Cmd+K`) with breadcrumb tracking and `/ai` slash-command detection.
  - **Zone C**: Tiled Split-Pane Workspace supporting up to **3 parallel panes** (Primary View + Cross-Functional SOP Comparison Pane + Inline `/ai` RAG Terminal).
- **Strict Zero-Hallucination RAG & Closed-Loop Knowledge Gaps**:
  - Queries matching verified company SOPs return grounded answers with document citations, versions, and confidence scores.
  - Queries with zero verified matches never hallucinate — they return `"No verified company knowledge found."` and automatically log/increment the question in the **Knowledge Gap Matrix** with 1-click conversion into a new SOP draft.
- **Mathematical Telemetry Engine**:
  - Live calculation of **Knowledge Coverage Index (`KCI`)**, **Team Adoption Velocity (`TAV`)**, and **Search Degradation Rate (`SDR`)**.
