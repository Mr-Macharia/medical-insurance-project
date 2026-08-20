# Medical Insurance Demo — AI-Native Portfolio Analysis

An AI-powered data-science showcase built on an audited **96,639-member** health-insurance
portfolio. A hybrid site — guided story, Power-BI-style dashboard, full report, and a live
model playground — fronted by a conversational copilot that can query the data, render
curated charts, score member profiles against trained models, and cite the report.

Built by Gichogu Macharia on the analysis in `Data-Science-Interview-Project`.

## Stack

- **UI**: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4
- **Agent UX**: CopilotKit v2 (`@copilotkit/react-core/v2`, `@copilotkit/runtime/v2`),
  Intelligence mode (hosted) for durable threads
- **Agent**: Python [Agno](https://agno.com) (AgentOS + AG-UI) on port 8000,
  model **DeepSeek `deepseek-v4-flash`**
- **Data**: DuckDB over parquet; 11 curated Plotly chart specs (binary `bdata` encoding,
  rendered with `plotly.js-dist-min` v3); 5 joblib model pipelines
  (**pinned** `scikit-learn==1.9.0`, `pandas==3.0.5`)
- **Charts in chat / dashboard / story**: `react-plotly.js` + error boundaries

## Agent tools

| Toolkit | Tools |
|---|---|
| DuckDB | ad-hoc SQL over the 96,639-row members view |
| Charts | `list_charts`, `show_chart`, `build_chart` |
| Models | `score_member` (cost + high-cost-risk + flagging), `list_model_cards` |
| Reports | section-indexed keyword retrieval over the 4 analysis reports |
| Web | Tavily search |
| Frontend | `navigate_to`, `set_dashboard_filters` |

## Prerequisites

- Node.js 20+, Python 3.12+, [uv](https://docs.astral.sh/uv/)

## Setup

```bash
npm install          # also installs Python deps via install:agent
```

`.env` (see `.env.example`):

```env
DEEPSEEK_API_KEY=...            # agent model
TAVILY_API_KEY=...              # web search tool
COPILOTKIT_LICENSE_TOKEN=...    # enables hosted Intelligence (threads)
AGENT_URL=http://localhost:8000 # UI -> agent wiring (default)
DATABASE_URL=                   # Postgres for agent session/thread history;
                                # unset -> local SQLite at agent/data/sessions.db
```

## Run (dev)

```bash
npm run dev          # UI (:3000) + agent (:8000) together
# or separately:
npm run dev:ui
npm run dev:agent
```

Pages: `/` overview · `/story` · `/report` · `/playground` · `/dashboard`

## Verify the agent environment

```bash
cd agent
uv run python smoke_test.py    # pins, model loads, DuckDB row count, chart specs
```

## Deployment notes

- **UI → Vercel**: standard Next.js deploy. Env: `DEEPSEEK_API_KEY`, `TAVILY_API_KEY`,
  `COPILOTKIT_LICENSE_TOKEN` (+ hosted `INTELLIGENCE_*` values from `.env`), and
  `AGENT_URL` pointing at the deployed agent.
- **Agent → Railway** (or any Python host): start command `uv run python main.py`
  from `agent/`, port 8000. `agent/data` and `agent/models` are committed to the
  repo (~7 MB total) so no artifact fetch step is needed.
- Intelligence is hosted CopilotKit Cloud — no local Docker stack required.

## Demo day

See `DEMO_CHEATSHEET.md` for verified questions, expected answers, and recovery steps.

## License

MIT
