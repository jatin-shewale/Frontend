# Frontend

This is the React + Vite frontend for the Autonomous Compliance platform.

It provides the enterprise UI for:
- overview dashboards
- backend operations and pipeline control
- report browsing and markdown preview
- document vault and upload analysis
- AI chatbot
- alerts, audit log, and ChromaDB visibility

## Stack

- React 18
- TypeScript
- Vite
- Framer Motion
- Lucide React
- Tailwind utilities with custom CSS styling

## Prerequisites

Before running the frontend, make sure:

1. Node.js 18+ is installed
2. The FastAPI backend is running at `http://localhost:8000`
3. The project root backend has been started with:

```bash
python app.py
```

## Install

From the project root:

```bash
cd Frontend
npm install
```

## Run In Development

```bash
cd Frontend
npm run dev
```

Vite will start on:

```text
http://localhost:5173
```

The dev server proxies these backend routes to FastAPI:

- `/api`
- `/reports`
- `/load-docs`
- `/scan`
- `/reset-db`

This proxy is configured in [vite.config.ts](/d:/Autonomous-Compliance/Frontend/vite.config.ts).

## Build

```bash
cd Frontend
npm run build
```

The production build is written to:

[`Frontend/dist`](/d:/Autonomous-Compliance/Frontend/dist)

## Preview Production Build

```bash
cd Frontend
npm run preview
```

## Authentication

The app currently includes a dummy login/signup screen.

- it is frontend-only
- it does not create real backend users
- it stores demo session state in `localStorage`

This is useful for product demos and UI flows.

## Main Pages

### 1. Overview

Shows:
- system metrics
- regulatory coverage
- recent reports
- alerts
- ChromaDB file summary
- latest registry entries by source

### 2. Operations

Lets users run backend actions:
- load internal documents
- run dry scan
- run full pipeline
- reset tracker database

Also shows:
- live task log
- execution status
- run history
- system prerequisites

### 3. Reports

Lets users:
- browse generated JSON reports
- inspect executive summary, impacts, drafts, and decisions
- preview markdown inside the app
- download JSON and Markdown

### 4. Document Center

Includes:
- Document Vault
- Analyze Upload

The vault reads documents from:
- [`internal_documents`](/d:/Autonomous-Compliance/internal_documents)
- [`data`](/d:/Autonomous-Compliance/data)

If you place files in either location, they can appear in the vault UI.

Supported vault file types:
- `.txt`
- `.md`
- `.pdf`

### 5. AI Chatbot

Provides a local-first chatbot that answers questions using:
- reports
- alerts
- internal documents
- available local Ollama model output when possible

### 6. Alerts And Audit

Shows:
- recent system alerts
- audit log
- ChromaDB persisted files
- readable Chroma previews
- email alert action support

## Important Frontend Files

- [App.tsx](/d:/Autonomous-Compliance/Frontend/src/App.tsx): app shell and page routing
- [Sidebar.tsx](/d:/Autonomous-Compliance/Frontend/src/components/Sidebar.tsx): navigation
- [Topbar.tsx](/d:/Autonomous-Compliance/Frontend/src/components/Topbar.tsx): top status bar
- [Dashboard.tsx](/d:/Autonomous-Compliance/Frontend/src/components/Dashboard.tsx): overview page
- [Operations.tsx](/d:/Autonomous-Compliance/Frontend/src/components/Operations.tsx): backend actions page
- [Reports.tsx](/d:/Autonomous-Compliance/Frontend/src/components/Reports.tsx): reports page
- [DocumentAnalyzer.tsx](/d:/Autonomous-Compliance/Frontend/src/components/DocumentAnalyzer.tsx): vault and upload analysis
- [ChatbotPage.tsx](/d:/Autonomous-Compliance/Frontend/src/components/ChatbotPage.tsx): chatbot page
- [AlertsAudit.tsx](/d:/Autonomous-Compliance/Frontend/src/components/AlertsAudit.tsx): alerts and audit page
- [AuthPage.tsx](/d:/Autonomous-Compliance/Frontend/src/components/AuthPage.tsx): dummy login/signup
- [api.ts](/d:/Autonomous-Compliance/Frontend/src/lib/api.ts): API client helpers
- [types.ts](/d:/Autonomous-Compliance/Frontend/src/types.ts): shared frontend types
- [index.css](/d:/Autonomous-Compliance/Frontend/src/styles/index.css): main styling

## Vault Notes

The document vault is backed by backend endpoints:

- `GET /api/internal-documents`
- `GET /api/internal-documents/content?path=...`

The backend now supports documents from both:
- `internal_documents/`
- `data/`

If new files do not appear:

1. restart `python app.py`
2. refresh the frontend
3. confirm the file is inside `internal_documents/` or `data/`

If you also want those documents embedded into ChromaDB, run:

```bash
python load_internal_docs.py
```

Or use the Operations page button:

- `Load internal documents`

## Troubleshooting

### Vault is empty

Check:
- backend is running
- frontend is calling the correct backend
- files exist in `internal_documents/` or `data/`
- backend was restarted after vault-related code changes

### API requests return 404

Usually means:
- backend is not running
- backend is running older code
- Vite dev server is running but FastAPI is not

Restart both:

```bash
python app.py
cd Frontend
npm run dev
```

### Reports show zeros

Older saved reports may contain empty structured output if the analysis model did not return valid diff/impact JSON during that run.

Re-run the full pipeline to generate improved reports with the latest fallback logic.

## Recommended Workflow

1. Start backend with `python app.py`
2. Start frontend with `npm run dev`
3. Open `http://localhost:5173`
4. Sign in with the dummy login
5. Load internal documents
6. Run a dry scan
7. Run the full pipeline
8. Review reports, decisions, alerts, and vault documents

## Build Verification

Current standard verification command:

```bash
npm run build
```

If this passes, the frontend is in a good state for local deployment through the backend.
