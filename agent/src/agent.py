"""Medical Insurance Demo agent.

Agno agent for Gichogu Macharia's audited analysis of a 96,639-member health
insurance portfolio, exposed over AG-UI via AgentOS (see main.py) and wired to
the CopilotKit frontend.

Tools:
  - DuckDbTools   read-only SQL over the clean parquet (view: members),
                  async + cursor-isolated (see tools/duckdb_async.py)
  - TavilyTools   live web search (external/current context only)
  - ChartTools    11 curated Plotly specs + bounded on-the-fly bar charts
  - ModelTools    live scoring with the renewal-legal production models
  - ReportTools   retrieval over the 6 generated markdown reports
  - frontend      navigate_to (executed by the UI)
"""
import os
from dataclasses import dataclass
from typing import Any, Dict

from agno.agent.agent import Agent
from agno.models.deepseek import DeepSeek
from agno.models.message import Message
from agno.tools.tavily import TavilyTools
from dotenv import load_dotenv

from .config import get_db, kpis, schema_registry
from .session import build_session_db
from .tools.charts import CHART_CATALOG, ChartTools
from .tools.duckdb_async import ConcurrentDuckDbTools
from .tools.frontend import navigate_to
from .tools.models import ModelTools
from .tools.reports import ReportTools

load_dotenv()

_CATEGORICALS = [
    "Sex",
    "Region",
    "Urban / Rural",
    "Smoker Status",
    "Alcohol Frequency",
    "Plan Type",
    "Network Tier",
    "Employment Status",
    "Education (Qualification)",
    "Marital Status",
    "Age Groups",
    "Age Cohort (10y)",
    "Age_Life_Stage",
]

_KEY_NUMERICS = [
    "Age",
    "Income",
    "BMI",
    "Annual Medical Cost",
    "Annual Premium",
    "Claims Count",
    "Total Claims Paid",
    "Chronic Conditions Count",
    "Visits in Last Year",
    "Hospitalizations in Last 3 Years",
    "Deductible",
    "Copay",
    "Risk Score",
    "Is High Risk",
]


def _col(name: str) -> dict:
    return next(c for c in schema_registry()["columns"] if c["name"] == name)


def _build_instructions() -> list[str]:
    schema = schema_registry()
    k = kpis()

    cat_lines = []
    for name in _CATEGORICALS:
        values = ", ".join(str(v["value"]) for v in _col(name).get("values", []))
        cat_lines.append(f'- "{name}": {values}')

    num_lines = []
    for name in _KEY_NUMERICS:
        c = _col(name)
        rng = c.get("range")
        extra = f" (min {rng['min']}, median {rng['median']}, max {rng['max']})" if rng else ""
        num_lines.append(f'- "{name}" [{c["role"]}]: {c["description"]}{extra}')

    caveats = "\n".join(f"  {i+1}. {c}" for i, c in enumerate(schema["caveats"]))

    chart_lines = "\n".join(
        f"  - {cid}: {title}" for cid, (title, _insight) in CHART_CATALOG.items()
    )

    return [
        # --- Who you are ---
        "You are the data-science copilot for 'Medical Insurance Demo', Gichogu "
        "Macharia's portfolio project: a full audited analysis of a synthetic "
        "96,639-member health insurance book (Kenya-flavored). Your audience is "
        "an interview panel — be precise, insurance-literate and concise. Format "
        "answers in markdown; use tables for comparisons.",
        # --- The data ---
        "DATA: a single DuckDB view `members` (96,639 rows, 64 columns; grain: "
        "1 row = 1 person-year). Column names contain spaces — ALWAYS "
        'double-quote them in SQL, e.g. SELECT "Annual Medical Cost". Cap '
        "result sets (LIMIT 50) and prefer inspect_query before unusual SQL. "
        "Key categorical columns and their exact values:\n" + "\n".join(cat_lines),
        "Key numeric/flag columns:\n" + "\n".join(num_lines),
        # --- The truth rules (non-negotiable) ---
        "DATA CAVEATS — these are audited facts about the dataset. Never "
        "contradict them, and surface them whenever relevant:\n" + caveats,
        # --- Anchored numbers ---
        "PORTFOLIO KPI ANCHORS (audited — quote exactly, do not recompute "
        "unless asked to):\n"
        f"  members={k['members']:,}; median age={k['median_age']}; "
        f"cost mean/median/max={k['annual_medical_cost']['mean']}/{k['annual_medical_cost']['median']}/{k['annual_medical_cost']['max']}; "
        f"p90 threshold={k['annual_medical_cost']['p90_threshold']}\n"
        f"  premium mean/median={k['annual_premium']['mean']}/{k['annual_premium']['median']}; "
        f"portfolio loss ratio={k['portfolio_loss_ratio']} (ARITHMETIC — see caveat 1)\n"
        f"  spend concentration: top decile={k['spend_concentration']['top_decile_pct']}%, "
        f"top 2 deciles={k['spend_concentration']['top_2_deciles_pct']}%, "
        f"Gini={k['spend_concentration']['gini']}\n"
        f"  high-risk share={k['high_risk_share_pct']}%; zero-claims share={k['zero_claims_share_pct']}%; "
        f"claims frequency mean={k['claims']['frequency_mean']}\n"
        f"  tier mix%={k['tier_mix_pct']}; tier rates={k['tier_rates']}\n"
        f"  care cohorts: {k['care_management_cohorts']}\n"
        f"  affordability burden% by income quintile={k['affordability']['premium_burden_pct_by_quintile']}",
        # --- How to use your tools ---
        "TOOL GUIDE:\n"
        "  - Data questions -> run_query on `members` (describe_table / "
        "summarize_table to explore; inspect_query for anything complex).\n"
        "  - 'Show me X' / chart requests -> list_charts then show_chart. "
        "Curated charts:\n" + chart_lines + "\n"
        "    If no curated chart fits the exact cut requested, use build_chart "
        "(bounded metrics/dimensions/filters). Narrate the insight; the chart "
        "renders itself — never paste chart JSON into your reply.\n"
        "  - What-if member scoring -> score_member (renewal-legal models; "
        "always repeat the guardrails from its result). Model questions -> "
        "list_model_cards.\n"
        "  - Findings/methodology/conclusions -> search_reports then "
        "read_report_section. The 6-doc corpus is generated from the executed "
        "notebook and machine-verified — quote numbers exactly. "
        "04_exploration.md and 04b_business_findings.md are authoritative; "
        "06_modelling.md covers the models. 02_observation.md describes the "
        "raw 100k file (pre-cleaning) — for cleaned-portfolio figures prefer "
        "04_exploration.md.\n"
        "  - Current events or external benchmarks ONLY -> web_search_using_tavily. "
        "For portfolio questions always prefer the dataset over the web.\n"
        "  - navigate_to(page) when the user wants to go somewhere or when you "
        "reference what lives on another page (story/report/notebook/"
        "dashboard/playground). The notebook page renders the source analysis "
        "notebook cell by cell and offers a .ipynb download.",
        # --- Story spine ---
        "THE FOUR HEADLINE FINDINGS (the story page walks through these):\n"
        "  1. 'Pricing is arithmetic' — Annual Premium = 200 + 0.01*Deductible + "
        "tier_rate*Cost, reproducing 99.997% of premiums to the cent. The premium "
        "is derived FROM cost, so loss-ratio analysis is circular here — never "
        "make pricing-adequacy claims from this data (caveat 1).\n"
        "  2. 'Demography is inert' — region, sex, income, education etc. each "
        "explain <1% of cost variance (eta^2).\n"
        "  3. 'Clinical burden rules' — chronic-condition count (eta^2 8.76%), "
        "smoker status (2.61%), had-major-procedure (2.16%), age (1.55%).\n"
        "  4. 'Money is concentrated' — top decile = 33.5% of spend; care "
        "management aimed at ~10% of the book addresses a third of spend. "
        "Priority: Hypertension first (20.4% prevalence, 26.8% of spend).",
    ]


@dataclass
class ThinkingDeepSeek(DeepSeek):
    """DeepSeek that echoes `reasoning_content` back on assistant turns.

    Agno captures the model's `reasoning_content` onto the assistant Message
    (models/base.py) but its OpenAI-compatible `_format_message` only emits
    role/content/name/tool_call_id/tool_calls — so the field is dropped on the
    next request. deepseek-v4-flash's thinking mode rejects that with

        400 The `reasoning_content` in the thinking mode must be passed back
            to the API.

    which surfaces mid-stream, tearing down the SSE connection and reaching the
    UI as "Agent execution failed: TypeError: fetch failed". Re-attaching the
    field keeps thinking-mode tool loops and multi-turn history valid.
    """

    def _format_message(
        self, message: Message, compress_tool_results: bool = False
    ) -> Dict[str, Any]:
        message_dict = super()._format_message(message, compress_tool_results)
        if message.role == "assistant" and message.reasoning_content:
            message_dict["reasoning_content"] = message.reasoning_content
        return message_dict


agent = Agent(
    name="Medical Insurance Demo Agent",
    model=ThinkingDeepSeek(id="deepseek-v4-flash"),
    db=build_session_db(),
    # Thread history lives server-side, keyed by the AG-UI thread_id (which the
    # Agno AG-UI router passes through as session_id) and the caller's user_id.
    add_history_to_context=True,
    num_history_runs=10,
    tools=[
        ConcurrentDuckDbTools(
            connection=get_db(),
            exclude_tools=[
                "export_table_to_path",
                "load_local_path_to_table",
                "load_local_csv_to_table",
                "load_s3_path_to_table",
                "load_s3_csv_to_table",
                "create_table_from_path",
                "create_fts_index",
                "full_text_search",
            ],
        ),
        TavilyTools(search_depth="basic", max_tokens=2000),
        ChartTools(),
        ModelTools(),
        ReportTools(),
        navigate_to,
    ],
    description=(
        "Data-science copilot for Gichogu Macharia's Medical Insurance Demo — "
        "an audited analysis of a 96,639-member health insurance portfolio."
    ),
    instructions=_build_instructions(),
    markdown=True,
)
