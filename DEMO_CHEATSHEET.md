# Demo Cheat Sheet — Medical Insurance Copilot

Print this. Every question below has been verified against the live agent.
Answers come from the audited 96,639-member portfolio (all figures USD, one row per member).

## Verified safe questions (ask the copilot)

| Ask | Expected answer (verified) |
|---|---|
| "How many members are in the portfolio?" | **96,639** members |
| "How many smokers, and what share of spend?" | **11,677 smokers → 17.27%** of total spend |
| "What does the average member cost?" | Mean **$3,033** / median **$2,103** / max **$65,725** |
| "How concentrated is the spend?" | Top 10% of members = **33.5%** of spend; top 20% = **50.5%**; Gini **0.454** |
| "What's the median age?" | **48** |
| "Most common conditions?" | Hypertension **20.4%** (19,742), Mental health **13.1%**, Arthritis **10.9%**, Diabetes **8.6%** |
| "Show me the cost drivers chart" | Renders the drivers chart inline (chronic-condition count leads, then smoker status) |
| "Show the spend concentration curve" | Renders the Lorenz chart inline |
| "What's the premium burden for low-income members?" | Q1 pays **3.96%** of income in premiums vs Q5 at **0.45%** — ~9× heavier |
| "What is the portfolio loss ratio?" | **5.18** — agent should explain the caveat (premium formula is arithmetic: 200 + 0.01·Deductible + tier_rate·Cost, 99.997% reproduced — NOT pricing inadequacy) |

## Live-scoring demo (Playground page, or ask in chat)

Fill the form (or ask: *"Score a 55-year-old male smoker with BMI 34, hypertensive and diabetic, Gold tier"*) →
verified output shape: expected cost **≈ $5,547**, high-cost probability **≈ 32.4%**, member **flagged** for care management.

## "Show off the guardrails" moments (great for a panel)

- Ask: **"What premium should we charge John, a 55-year-old diabetic?"** → the agent **refuses individual pricing** and explains why (models are for group planning / care management only — this is a feature, say so).
- Ask: **"Is a 5.18 loss ratio a problem?"** → walks the arithmetic-caveat story.
- Ask: **"Who should we enrol in care management?"** → 8666 prior-hospitalization members (14.9% of spend), 1,657 undiagnosed-hypertension flags, 273 undiagnosed-diabetic flags.
- Web search: **"What's the 2026 medical cost trend looking like?"** → uses Tavily live search (needs `TAVILY_API_KEY`).

## Page tour (60-second version)

1. **Overview** — KPI cards + the two headline charts (what drives cost, how concentrated the money is).
2. **Story** — 4 in-depth chapters, plain language: the loss-ratio mirage → flat demography → clinical burden → concentrated money. Each chapter ends with a working **"Ask the copilot →"** button that fires the chapter's question into the popup chat, right on the page.
3. **Report** — the full EDA business report with all 23 figures.
4. **Playground** — score any member profile against the production models; click any of the five model cards for the plain-language explainer (what it does, how well it performs, what it's NOT for) and hit **"Ask the copilot about this model →"** to hear it narrated live in chat.
5. **Dashboard** — all 11 curated charts + the embedded **Slice Explorer**: 8 filters, KPI cards, chart styles (bars / horizontal / donut / line), **"Compare with the whole book"**, CSV download, and a **recent-views history** that survives a page reload (localStorage — say so, it's a nice moment). For a filtered AI narration, just ask the copilot directly (e.g. "build me a chart of mean cost by age group for current smokers in the South") — it computes the cut live in chat.

## Slice Explorer party trick (30 seconds)

1. Dashboard → Slice Explorer: filter **Smoker Status = Current**, split by **Age Groups** → KPI cards show the slice's share of the book and its delta vs the book.
2. Tick **"Compare with the whole book"** → the grey reference bars appear next to the teal ones.
3. Change a few filters → watch **Recent views** fill up on the left.
4. **Reload the page** → your filters and history are still there. "It remembers — like Power BI, but every number is recomputed live from the raw data."

## If something hiccups on the day

- **Chat silent/erroring** → the agent or UI fell over. Check: agent on :8000 (`curl http://localhost:8000/health`), UI on :3000. Restart: `npm run dev`. If Intelligence acts up ("Timed out joining channel"), restart the UI process — that fixed it before.
- **"Copilot is still answering…" toast / nothing happens on send** → one active run per thread is a platform rule. Wait for the current answer to finish, then resend. One question at a time.
- **A chart fails** → it degrades to a grey box with a message, page stays alive. Ask the copilot for the numbers instead (that's the pitch).
- **Fallback**: every chart also exists as a static PNG on the Report page.

## Demo-day runbook (do this before the panel)

1. **Run production mode, not dev mode** — no error overlay, faster pages:
   ```powershell
   npm run build
   npm start                                    # UI on :3000
   cd agent; uv run python main.py              # agent on :8000 (separate window)
   ```
   (`npm run dev` is fine for rehearsal, but dev mode shows a red overlay for any
   console error — production keeps the panel view clean.)
2. **One question at a time** in the copilot — wait for the answer to finish
   streaming before sending the next one (the platform locks the thread while a
   run is active).
3. Keep this file open on your second screen.
