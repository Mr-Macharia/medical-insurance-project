# AGENTS.md

## What this repo is

AI-native showcase of a 96,639-member medical-insurance portfolio analysis
(source project: `C:\Gichogu\Programming\Data-Science-Interview-Project`).
Next.js UI + CopilotKit v2 + Python Agno agent. Deploys as ONE Railway
container (see Deployment); localhost dev unchanged.

## Layout

- `src/app/` — pages: `page.tsx` (Overview), `story/`, `report/`, `playground/`, `dashboard/`
- `src/app/api/copilotkit/[[...slug]]/route.ts` — runtime endpoint; switches between
  hosted **Intelligence** mode (when `COPILOTKIT_LICENSE_TOKEN` set) and
  `InMemoryAgentRunner`. Base path `/api/copilotkit`, `useSingleEndpoint={false}`.
- `src/components/app-shell.tsx` — ALL CopilotKit wiring: `useRenderTool`,
  `useFrontendTool` (`navigate_to` — the ONLY frontend tool), `useAgentContext`
  (current page + `PAGE_HINTS` content hint), `useConfigureSuggestions`. Popup
  header/welcome/disclaimer are customized via slot props-objects
  (`header={{ titleContent }}`, `welcomeScreen={{ welcomeMessage }}`,
  `input={{ showDisclaimer: false }}` — `SlotValue` accepts Partial props).
  **No trailing commas in JSX attributes** (Turbopack mis-parses them as
  "Unterminated regexp literal").
- `src/components/plotly-chart.tsx` — `PlotlyChart` + `sanitizeSpec` (log-axis bars →
  linear; plotly.js crashes in `setScale` otherwise) + `ChartErrorBoundary`.
- `src/lib/charts.ts` — chart-spec loading/registry helpers. Its insight strings mirror
  `agent/src/tools/charts.py` CHART_CATALOG (plain language) — edit both together.
- `src/lib/models.ts` — plain-language overlay for the 5 production models (keyed by
  `model_name`; the audited facts stay in generated `public/meta/models.json` — do not
  edit that). Drives the playground's clickable model cards + "Ask the copilot" bridge.
- `agent/` — Agno agent. `main.py` (AgentOS+AGUI, :8000, `/health`, `/agui`,
  `POST /slice-chart` — deterministic filtered chart for the dashboard, no LLM;
  served with `reload=False`, do NOT re-enable: uvicorn's statreload watcher has
  crashed this machine with WinError 1450 and killed in-flight runs),
  `src/agent.py` (agent def, DeepSeek `deepseek-v4-flash`), `src/tools/{charts,models,reports,frontend}.py`,
  `gradio_explorer.py` (Power BI-style slice explorer mounted at `/gradio`: 8-filter
  rail = `_FILTERABLE`, KPI cards, chart-style radio bar/barh/pie/line, whole-book
  compare (additive metrics compare as % shares), CSV download, clickable
  recent-views history via `gr.State`+`gr.Dataset`, persistence via
  `gr.BrowserState(storage_key="slice-explorer-v1")`. Theme/css are exported as
  `EXPLORER_THEME`/`EXPLORER_CSS` and passed to `gr.mount_gradio_app` — Gradio 6
  deprecates them on `gr.Blocks`. A `_SUPPRESS_S` window swallows the `.change`
  burst after programmatic control resets; dropdown values are queried from
  DuckDB at startup, never hardcoded), `smoke_test.py`, `inspect_charts.py`.
- The agent also exposes `POST /slice-chart` (deterministic filtered chart,
  no LLM; filter contract `Column=value;...`, e.g. `Region=South;Smoker Status=Current`
  — same `_parse_where` parser as the `build_chart` tool). Currently NOT wired
  into the UI: the dashboard's slice flow is chat-driven on purpose ("Ask copilot
  to narrate this slice" fires a prompt into the shared thread and routes to
  `/chat`). A Next.js proxy route was built and removed — re-add only if a page
  needs direct deterministic filtering.
- `agent/data/` — parquet + `meta/{schema,kpis,models}.json` + `charts/` (11 specs) + `reports/` (6 md).
  Mirrored for the UI under `public/{charts,meta,figures}` + `public/reports/` (all 6 md,
  so the brief's relative cross-links resolve).
- `agent/models/` — 5 model pipelines + JSON sidecars.

## Reports provenance (pagegen)

The 6 report docs are **generated, not hand-authored**: the source project builds
`notebook.ipynb` from `notebook_src/`, executes it, then `pagegen/` (extract.py →
facts.json → build_pages.py → verify.py) interpolates every number from a notebook
output and machine-verifies each page. Corpus: `01_data_dictionary.md`,
`02_observation.md`, `03_cleaning.md`, `04_exploration.md`,
`04b_business_findings.md`, `06_modelling.md` (excluded on purpose:
`05_dashboard.md`/`index.md` = notebook meta, `interview_prep.md` = private).
`04_exploration.md` + `04b_business_findings.md` are authoritative;
`02_observation.md` describes the raw 100k file (pre-cleaning). Docs use
`assets/…` image paths — the report page rewrites them to `/figures/`.
Sync from `docs/` of the source project; never hand-edit numbers in them.

## Hard-won conventions — do not regress

- **Models load with `joblib.load`, NEVER `pickle.load`** (files are zlib-compressed
  joblib dumps; magic bytes `78 5E`). Exact pins: `scikit-learn==1.9.0`, `pandas==3.0.5`.
  The renewal pipelines also require the top-level **`agent/model_features.py`**
  module at unpickle time (their FunctionTransformer pickles by reference to it) —
  without it `joblib.load` raises `ModuleNotFoundError: model_features`. Keep it
  byte-identical to the source project's `scripts/model_features.py`.
- **Chart specs use Plotly binary `bdata` encoding** (plotly.py 6.9). Render only with
  `plotly.js-dist-min@3` via `react-plotly.js/factory`, dynamic import, `ssr: false`,
  always through `PlotlyChart` (sanitizer + error boundary).
- **DuckDB**: column names contain spaces — always double-quote identifiers.
  Members view = 96,639 rows, one row per member.
- Agent id is **`"default"`** everywhere (runtime route, `useAgent`, UI).
- Theme: teal `#0e7490` family via CSS vars in `globals.css` — no hard-coded hex in pages.
- Loss ratio (5.18) is circular by construction (premium is a formula of cost,
  reproducing 99.997%) — any agent/prompt/UI text must preserve that caveat.
- riskB_renewal_calibrated operating threshold is **0.235** (calibrated
  probability, 10% capacity) — from the registry, not hardcoded.

## Deployment (Railway, single container)

- Root `Dockerfile` (multi-stage): stage 1 builds the UI (`npm ci
  --ignore-scripts` + `next build`); stage 2 = node:22-slim + uv binary,
  `uv sync --locked` in `agent/` (managed CPython 3.14 via `UV_PYTHON=3.14`),
  prod-only node_modules, `entrypoint.sh` runs both processes.
- `entrypoint.sh`: agent on internal :8000, `next start` on public `$PORT`.
- Browsers never see :8000 — the dashboard's Gradio iframe uses
  `NEXT_PUBLIC_EXPLORER_URL=/gradio` and `next.config.ts` rewrites
  `/gradio/*` → `http://127.0.0.1:8000/gradio/*` (Gradio 6 queue is SSE, so
  the HTTP rewrite proxies it; dev is unaffected — iframe default stays
  `localhost:8000/gradio`).
- Server-side agent traffic stays in-container via `AGENT_URL=http://localhost:8000`.
- **Set `COPILOTKIT_LICENSE_TOKEN` on Railway BEFORE first build** — it's a
  Docker `ARG`; `NEXT_PUBLIC_COPILOTKIT_THREADS_ENABLED` is baked at build
  time (see next.config.ts). Also set `DEEPSEEK_API_KEY`, `TAVILY_API_KEY`.
  Leave `INTELLIGENCE_API_URL`/`INTELLIGENCE_GATEWAY_WS_URL` unset (managed
  Intelligence). `identifyUser` is a demo stub — all visitors share one
  thread history until real auth lands.
- `.dockerignore` keeps `.env*`, `.venv`, `node_modules`, `.copilotkit/` out
  of the image. Secrets must never be committed (`.env*` is gitignored).

## Environment / tooling gotchas (Windows)

- `uv` is NOT on PATH in fresh shells: use `C:\Users\gicho\.local\bin\uv.exe`.
- PowerShell 5.1: `Invoke-WebRequest` fails in non-interactive mode — use `curl.exe`.
  Inline `curl -d '{...}'` mangles quotes — write the body to a temp file and use `-d @file`.
- Logs: agent `$env:TEMP\opencode\agent.log`, UI `$env:TEMP\opencode\next.log` (+`.err`).
- Start agent: `Start-Process uv.exe -ArgumentList 'run','python','main.py' -WorkingDirectory agent\`.
  UI: `npm run dev:ui` (or `npm run dev` for both).

## Testing / verification

- After any Python dep change: `cd agent; uv run python smoke_test.py` (must pass:
  pins, 5/5 models predict, 96,639 rows, 11 charts load).
- Agent-only: direct AG-UI SSE POST to `http://localhost:8000/agui`.
- E2E chat: `POST /api/copilotkit/agent/default/run` with **UUID** threadId/runId/message ids
  (accepts, returns joinToken; events stream over the Intelligence gateway WS). Confirm via
  `GET /api/copilotkit/threads/{threadId}/messages?agentId=default`.
- If runs 502 with "Timed out joining channel": restart the Next.js dev process first.

## Scope rules

- Only 1 frontend tool exists (`navigate_to`) — `set_dashboard_filters` was removed
  along with the dashboard filter bar (the Gradio Slice Explorer owns filtering now);
  do not re-add removed tools (e.g. `set_theme_color` was deliberately deleted).
  "Ask the copilot" buttons fire a prompt into the shared thread and open the popup
  in place via `useCopilotChatConfiguration().setModalOpen(true)` — no navigation.
- No Pinecone/RAG service — report retrieval is section-indexed keyword matching on purpose.
- No auth, no persistence beyond Intelligence threads, no channels work.
