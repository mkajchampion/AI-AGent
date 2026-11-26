# ACCA MA (F2) Command Center — AI Exam Tutor & Question Lab

A full-stack **ACCA Management Accounting (MA / F2)** interactive study platform built with **React 19 + Vite + TypeScript + Tailwind CSS + Express + Gemini AI (`@google/genai`)**.

## Core Modules

1. **AI ACCA MA (F2) Exam Tutor** (`/src/components/TutorView.tsx`, `/server/gemini.ts`)
   - **6 Coaching Modes**: `Explain + Trap`, `Exam Quiz`, `Step Solver`, `MTQ Coach`, `AI Marking`, and `Diagnostic`.
   - **Backend-Grounded System Instructions**: Automatically injects the active Syllabus Area's Essential Reading checkpoints, core formulas, and ACCA Examiner Traps from `/server/curriculumBank.ts`.
   - **Pedagogical & Error-Interception Rules**:
     - Clean math notation (`×`, `÷`, `√`, `²`, `−` — never raw LaTeX).
     - Beginner Formula Rule (plain English -> symbol decode -> why it works -> tiny plug-in example).
     - 4-Step Calculation Pipeline (Given Data -> Intermediate Verification -> Final Answer -> Examiner Trap).
     - Diagnostic Error Taxonomy (Rounding/Truncation, Excel IF/absolute syntax, non-cash NPV/Cash Budget items, working backwards variances, Labour Paid vs Worked, syllabus root dependencies).
     - Interactive CBE Quiz Cards rendered automatically from fenced `json` blocks with Zero Partial Marking on Select-TWO questions.
   - **29-Topic Guided Drills**, **BPP/Kaplan Instant Kit Drills**, **10-Mark Section B MTQ Bank**, **Screenshot Solver**, and **Structured AI Examiner Marking**.

2. **AI Question Lab (MCQs & MTQs) & Master SQLite 3 FTS5 Knowledge Base** (`/src/components/QuestionLabView.tsx`, `/server/knowledgeDb.ts`, `/server/curriculumBank.ts`, `/server/gemini.ts`)
   - Auto-bootstraps a unified persistent SQLite 3 + FTS5 database (`/server/data/acca_ma_f2_master.db` seeded from `/server/data/acca_ma_f2_master.sql` and merged with `/server/data/acca_chatbot_knowledge_base.sql`) containing 6 syllabus areas with prerequisite dependencies, 24 canonical sources, 14 Master study chapters, 25 official formulas, 13 structured Examiner Trap codes (`ERR_*` with `chatbot_intercept` rules), 44 100%-verified Master questions + supplemental Kaplan/BPP questions, 910 official ACCA math table rows (300 PV + 300 Annuity + 310 Standard Normal Z), and a 14-day revision plan (`GET /api/kb/stats`, `GET /api/kb/chapters`, `GET /api/kb/search`, `GET /api/kb/math-lookup`).
   - Includes `/server/data/ingest_local_pdfs.py` to batch-ingest additional local PDF/DOCX/MD/TXT study files directly into `raw_document_chunks` and `kb_search`.
   - Grounds both the **AI Exam Tutor** (with Qualitative vs Quantitative routing, prerequisite dependency mapping, trap intercepts, and exact PV/Annuity/Z table injection) and the **Question Lab** (`GET /api/question-lab/catalog`, `POST /api/question-lab/generate`, `POST /api/question-lab/instant-bank`) to check **Chapters Learned** via brand-new, non-repeating:
     - **Both · Section A MCQs + 10-Mark Section B MTQ Case**
     - **Section A Objective Tests (2-mark MCQs & Select-TWO Zero Partial Marking)**
     - **Section B 10-Mark Multi-Task Questions (Case Scenario + 5 linked 2-mark tasks)**

3. **Exam Readiness Dashboard, 14-Day Plan & 48h Weak-Area Alerts** (`/src/components/DashboardView.tsx`, `/src/components/WeakAreaReminderCenter.tsx`)
   - Live Readiness Gauge (50% CBE pass line), Area A–F accuracy breakdown, Adaptive Study Loop, 12-question Baseline Diagnostic, and 48-hour Weak Area desktop + persistent toast reminders.

4. **50-Mark Timed CBE Mock Exam, 9-Simulator Sandbox Lab, Revision & Traps, and Official 4-Page Formulae & Tables**.

## Environment Variables (`.env`)

```env
GEMINI_API_KEY="your-gemini-api-key"
PORT=3000
```

## Running Locally

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
NODE_ENV=production npm start
```
