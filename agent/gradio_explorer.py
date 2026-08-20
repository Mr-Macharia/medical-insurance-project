"""Gradio interactive explorer — mounted inside the agent's FastAPI app.

Power BI-style self-serve slicing over the 96,639-row members view: a filter
rail (all 8 filterable columns), live KPI cards, a chart panel with chart-type
switching and whole-book comparison, a clickable history of recent views, and
browser persistence (localStorage via gr.BrowserState) so a presenter can
reload the page mid-demo and pick up exactly where they left off. Every change
re-queries DuckDB directly — no LLM involved.

Mounted at /gradio by main.py via gr.mount_gradio_app. In Gradio 6 the theme
and css are app-level: they are passed to mount_gradio_app (NOT to gr.Blocks,
where they are deprecated). Reuses the _parse_where allowlist from the chart
tools — one filter grammar everywhere.
"""

import csv
import os
import tempfile
import time

import gradio as gr
import plotly.graph_objects as go

from src.config import column, get_db, schema_registry
from src.tools.charts import _BUILD_METRICS, _FILTERABLE, _parse_where

TEAL = "#0e7490"  # teal-700 — slice trace
BOOK_GREY = "#cbd5e1"  # slate-300 — whole-book reference trace
_TOTAL_MEMBERS = 96_639
_HISTORY_CAP = 12
# After a programmatic control reset (history restore / clear / browser
# restore on load), .change fires once per control — Gradio's .change listens
# to function updates as well as user input. This window swallows that burst
# so one restore doesn't run 13 queries and flood the history.
_SUPPRESS_S = 1.0

_GROUP_CHOICES = [
    "Age Groups",
    "Region",
    "Smoker Status",
    "Network Tier",
    "Plan Type",
    "Sex",
    "Urban / Rural",
    "Employment Status",
    "Marital Status",
    "Chronic Conditions Count",
]

_CHART_TYPES = [
    ("Bars", "bar"),
    ("Horizontal bars", "barh"),
    ("Donut", "pie"),
    ("Line", "line"),
]
# Metrics whose values are additive — compared as shares so slice vs book
# stays readable; everything else compares raw (means/shares are comparable).
_ADDITIVE_METRICS = {"members", "total_cost"}

_DEFAULTS = {
    "metric": "mean_cost",
    "group_by": "Age Groups",
    "chart_type": "bar",
    "compare": False,
    "top_n": 12,
}


# --------------------------------------------------------------------- #
# Theming (consumed by main.py's mount_gradio_app call — Gradio 6 style) #
# --------------------------------------------------------------------- #


class ExplorerTheme(gr.themes.Base):
    """Teal/slate theme matching the Next.js app's globals.css palette."""

    def __init__(self):
        super().__init__(
            primary_hue=gr.themes.colors.teal,
            neutral_hue=gr.themes.colors.slate,
            font=["ui-sans-serif", "system-ui", "Segoe UI", "sans-serif"],
        )
        self.set(
            body_background_fill="#f8fafc",
            block_background_fill="#ffffff",
            block_border_color="#e2e8f0",
            block_radius="12px",
            button_primary_background_fill="#0f766e",
            button_primary_background_fill_hover="#115e59",
            button_primary_text_color="#ffffff",
        )


EXPLORER_THEME = ExplorerTheme()

EXPLORER_CSS = """
.gradio-container { max-width: 1560px !important; }
.x-kicker { font-size: 11px; font-weight: 800; letter-spacing: .12em;
  text-transform: uppercase; color: #0f766e; }
.x-title { font-size: 22px; font-weight: 800; color: #0f172a; margin: 2px 0; }
.x-sub { font-size: 13px; color: #475569; margin-bottom: 6px; }
.kpi-row { display: flex; flex-wrap: wrap; gap: 10px; margin: 4px 0 10px; }
.kpi-card { flex: 1 1 140px; min-width: 132px; background: #fff;
  border: 1px solid #e2e8f0; border-radius: 12px; padding: 10px 14px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, .05); }
.kpi-label { font-size: 10px; font-weight: 700; letter-spacing: .08em;
  text-transform: uppercase; color: #64748b; }
.kpi-value { font-size: 21px; font-weight: 800; color: #0f172a; margin-top: 2px; }
.kpi-sub { font-size: 11px; color: #0f766e; font-weight: 600; margin-top: 1px; }
.filter-rail { background: #fff; border: 1px solid #e2e8f0;
  border-radius: 14px; padding: 6px 14px 12px; }
.rail-title { font-size: 11px; font-weight: 800; letter-spacing: .1em;
  text-transform: uppercase; color: #64748b; margin: 8px 0 2px; }
"""


# --------------------------------------------------------------------- #
# Data access                                                           #
# --------------------------------------------------------------------- #


def _distinct_values(col: str) -> list[str]:
    """Dropdown choices straight from DuckDB (hardcoded lists go stale — the
    old explorer silently missed two Age Groups buckets)."""
    rows = get_db().execute(
        f"SELECT DISTINCT {column(col)} FROM members ORDER BY 1"
    ).fetchall()
    return [str(r[0]) for r in rows]


def _slice_rows(metric: str, group_by: str, filters_str: str):
    """Grouped aggregate + slice member count for one filter string."""
    agg, target, _ = _BUILD_METRICS[metric]
    value_expr = f"{agg}({column(target)})" if target != "*" else "COUNT(*)"
    where_sql, params = _parse_where(filters_str)
    rows = get_db().execute(
        f"SELECT {column(group_by)} AS bucket, {value_expr} AS v "
        f"FROM members{where_sql} GROUP BY 1 ORDER BY 2 DESC LIMIT 40",
        params,
    ).fetchall()
    n = get_db().execute(
        f"SELECT COUNT(*) FROM members{where_sql}", params
    ).fetchone()[0]
    return rows, int(n)


_KPI_SQL = (
    f"SELECT COUNT(*), AVG({column('Annual Medical Cost')}), "
    f"MEDIAN({column('Annual Medical Cost')}), "
    f"AVG({column('Annual Premium')}), AVG({column('Is High Risk')}) "
    "FROM members"
)
_BOOK_KPIS: tuple | None = None


def _kpis(filters_str: str) -> tuple:
    """(n, mean_cost, median_cost, mean_premium, high_risk_share)."""
    where_sql, params = _parse_where(filters_str)
    return get_db().execute(_KPI_SQL + where_sql, params).fetchone()


def _book_kpis() -> tuple:
    """Whole-book aggregates never change — compute once, reuse forever."""
    global _BOOK_KPIS
    if _BOOK_KPIS is None:
        _BOOK_KPIS = _kpis("")
    return _BOOK_KPIS


# --------------------------------------------------------------------- #
# Rendering                                                             #
# --------------------------------------------------------------------- #


def _fmt(v: float) -> str:
    return f"{v:,.0f}"


def _delta_txt(slice_v: float, book_v: float, pct: bool = True) -> str:
    if not book_v:
        return ""
    if pct:
        return f"{(slice_v - book_v) / book_v:+.0%} vs book"
    return f"{(slice_v - book_v) * 100:+.1f} pts vs book"


def _kpi_html(filters_str: str) -> str:
    n, mean_c, med_c, mean_p, hr = _kpis(filters_str)
    bn, bmean, bmed, bprem, bhr = _book_kpis()
    if not n:
        return (
            "<div class='kpi-row'><div class='kpi-card'>"
            "<div class='kpi-label'>Members in view</div>"
            "<div class='kpi-value'>0</div>"
            "<div class='kpi-sub'>no members match — remove a filter</div>"
            "</div></div>"
        )
    pct = 100.0 * n / _TOTAL_MEMBERS
    cards = [
        ("Members in view", f"{n:,}", f"{pct:.1f}% of the whole book"),
        ("Mean annual cost", _fmt(mean_c), _delta_txt(mean_c, bmean)),
        ("Median annual cost", _fmt(med_c), _delta_txt(med_c, bmed)),
        ("Mean premium", _fmt(mean_p), _delta_txt(mean_p, bprem)),
        ("High-risk share", f"{hr:.1%}", _delta_txt(hr, bhr, pct=False)),
    ]
    inner = "".join(
        f"<div class='kpi-card'><div class='kpi-label'>{label}</div>"
        f"<div class='kpi-value'>{value}</div>"
        f"<div class='kpi-sub'>{sub}</div></div>"
        for label, value, sub in cards
    )
    return f"<div class='kpi-row'>{inner}</div>"


def _align_book(slice_labels: list[str], book_rows) -> list[float]:
    """Whole-book values re-ordered to the slice's bucket order (0 if absent)."""
    book_map = {str(b): float(v) for b, v in book_rows}
    return [book_map.get(lbl, 0.0) for lbl in slice_labels]


def _make_figure(
    metric: str,
    group_by: str,
    chart_type: str,
    compare: bool,
    top_n: int,
    filters_str: str,
) -> go.Figure:
    _, _, metric_label = _BUILD_METRICS[metric]
    is_share = metric == "high_risk_share"

    rows, n = _slice_rows(metric, group_by, filters_str)
    fig = go.Figure()
    if not rows:
        fig.add_annotation(
            text="No members match these filters — try removing one.",
            showarrow=False,
            font={"size": 14, "color": "#64748b"},
        )
        fig.update_layout(height=440, template="plotly_white")
        return fig

    # Line charts read left-to-right in natural bucket order (the bucket
    # labels are number-prefixed, so alphabetical == chronological) and use
    # all buckets; bars/donuts rank by value and honour the Top-N slider.
    if chart_type == "line":
        rows = sorted(rows, key=lambda r: str(r[0]))
    else:
        rows = rows[:top_n]
    labels = [str(r[0]) for r in rows]
    values = [float(r[1]) for r in rows]

    book_values: list[float] | None = None
    y_title = metric_label
    if compare:
        book_rows, _ = _slice_rows(metric, group_by, "")
        book_values = _align_book(labels, book_rows)
        if metric in _ADDITIVE_METRICS:
            # Raw counts would dwarf the slice — compare shares instead.
            sv, bv = sum(values), sum(book_values)
            values = [100 * v / sv for v in values] if sv else values
            book_values = [100 * v / bv for v in book_values] if bv else book_values
            y_title = "Share of total (%)"

    hover = "%{y:.1%}" if is_share else "%{y:,.0f}"
    title = f"{metric_label} by {group_by}"
    if compare:
        title += " — this view vs the whole book"

    if chart_type == "pie":
        if compare and book_values is not None:
            fig.add_trace(
                go.Pie(
                    labels=labels, values=values, hole=0.42, name="This view",
                    domain={"x": [0.0, 0.46]}, title={"text": "This view"},
                    marker={"colors": None}, sort=False,
                    textinfo="percent", hovertemplate="%{label}: %{value:,.0f}<extra>This view</extra>",
                )
            )
            fig.add_trace(
                go.Pie(
                    labels=labels, values=book_values, hole=0.42,
                    name="Whole book", domain={"x": [0.54, 1.0]},
                    title={"text": "Whole book"}, sort=False,
                    textinfo="percent", hovertemplate="%{label}: %{value:,.0f}<extra>Whole book</extra>",
                )
            )
        else:
            fig.add_trace(
                go.Pie(
                    labels=labels, values=values, hole=0.42, sort=False,
                    textinfo="percent",
                    hovertemplate="%{label}: %{value:,.0f}<extra></extra>",
                )
            )
    elif chart_type == "line":
        fig.add_trace(
            go.Scatter(
                x=labels, y=values, mode="lines+markers", name="This view",
                line={"color": TEAL, "width": 3}, marker={"size": 7},
                hovertemplate="%{x}: " + hover + "<extra></extra>",
            )
        )
        if compare and book_values is not None:
            fig.add_trace(
                go.Scatter(
                    x=labels, y=book_values, mode="lines+markers",
                    name="Whole book", line={"color": BOOK_GREY, "width": 2, "dash": "dot"},
                    marker={"size": 5},
                    hovertemplate="%{x}: " + hover + "<extra>Whole book</extra>",
                )
            )
    elif chart_type == "barh":
        fig.add_trace(
            go.Bar(
                x=values, y=labels, orientation="h", name="This view",
                marker_color=TEAL,
                hovertemplate="%{y}: %{x:,.0f}<extra></extra>",
            )
        )
        if compare and book_values is not None:
            fig.add_trace(
                go.Bar(
                    x=book_values, y=labels, orientation="h",
                    name="Whole book", marker_color=BOOK_GREY,
                    hovertemplate="%{y}: %{x:,.0f}<extra>Whole book</extra>",
                )
            )
        fig.update_layout(yaxis={"autorange": "reversed"})
    else:  # "bar"
        fig.add_trace(
            go.Bar(
                x=labels, y=values, name="This view", marker_color=TEAL,
                hovertemplate="%{x}: " + hover + "<extra></extra>",
            )
        )
        if compare and book_values is not None:
            fig.add_trace(
                go.Bar(
                    x=labels, y=book_values, name="Whole book",
                    marker_color=BOOK_GREY,
                    hovertemplate="%{x}: " + hover + "<extra>Whole book</extra>",
                )
            )

    layout = {
        "title": {"text": title, "font": {"size": 15}},
        "template": "plotly_white",
        "height": 440,
        "margin": {"t": 60, "b": 110, "l": 70, "r": 20},
        "font": {"family": "ui-sans-serif, system-ui, sans-serif"},
        "barmode": "group",
        "legend": {"orientation": "h", "y": 1.12},
    }
    if chart_type not in ("pie",):
        layout["xaxis"] = {"title": {"text": group_by}} if chart_type == "bar" else {}
        layout["yaxis"] = (
            {"title": {"text": y_title}}
            if chart_type == "barh"
            else {"title": {"text": y_title}, "tickformat": ".0%" if is_share else None}
        )
        if chart_type == "bar" and is_share:
            layout["yaxis"] = {"title": {"text": y_title}, "tickformat": ".0%"}
    fig.update_layout(**layout)
    return fig


def _readout(n: int, filters_str: str) -> str:
    pct = 100.0 * n / _TOTAL_MEMBERS if _TOTAL_MEMBERS else 0.0
    if not n:
        return "**No members match these filters.** Remove one to see the book again."
    line = f"**{n:,} members** match — that's **{pct:.1f}%** of the whole book."
    if filters_str:
        pretty = " · ".join(p.replace("=", " = ") for p in filters_str.split(";"))
        line += f"\n\nFilters in play: {pretty}"
    else:
        line += "\n\nNo filters — you're looking at the entire portfolio."
    return line


# --------------------------------------------------------------------- #
# History helpers                                                       #
# --------------------------------------------------------------------- #


def _entry_label(metric: str, group_by: str, filters_str: str) -> str:
    metric_label = _BUILD_METRICS[metric][2]
    where = filters_str.replace(";", " · ") if filters_str else "whole book"
    return f"{metric_label} by {group_by} — {where}"


def _samples(history: list[dict]) -> list[list[str]]:
    """Newest-first one-column samples for the history Dataset."""
    return [
        [f"{e['t']} · {e['label']} ({e['n']:,} members)"]
        for e in reversed(history)
    ]


def _record(state: dict, controls: dict, n: int) -> dict:
    """Append the current view to history unless it repeats the last entry."""
    sig = repr(sorted(controls.items()))
    history = state.setdefault("history", [])
    if history and history[-1]["sig"] == sig:
        return state
    history.append(
        {
            "sig": sig,
            "t": time.strftime("%H:%M"),
            "label": _entry_label(
                controls["metric"], controls["group_by"], controls["_filters_str"]
            ),
            "n": n,
            "controls": {k: v for k, v in controls.items() if not k.startswith("_")},
        }
    )
    del history[: max(0, len(history) - _HISTORY_CAP)]
    return state


# --------------------------------------------------------------------- #
# "About this data" content (plain language — written for a non-technical #
# audience; the loss-ratio caveat is load-bearing, do not soften it)      #
# --------------------------------------------------------------------- #

_ABOUT_MD = """
### What you're looking at

This explorer sits on top of a portfolio of **96,639 health-insurance members** —
one row per person, describing one year of their medical costs, premiums, health
conditions, and demographics. Pick filters on the left and every number on the
page is recomputed **directly from the data by Python** — there is no AI guessing
on this page. (The AI copilot lives on the main site and reads the same data.)

### What the measures mean

- **Mean annual cost** — everyone's medical bills added up and divided by the
  number of members. A few very large bills pull it upward.
- **Median annual cost** — the middle member's bill: half of members cost less,
  half cost more. A better picture of the "typical" member than the mean.
- **Total annual cost** — all medical bills in the current view, added together.
- **Members** — how many members match your filters.
- **Mean annual premium** — the average premium members in this view pay.
- **High-risk share** — the percentage of members flagged as high risk
  (expected to land in the most expensive 10% of the book).

### The tools on the Explorer tab

- **Filters** narrow the view — combine as many as you like (e.g. *South* region
  + *current smokers*).
- **Split it by** chooses how the bars are grouped; **Chart style** switches
  between bars, horizontal bars, donut, and line.
- **Compare with the whole book** draws the filtered view next to the full
  portfolio, so you can see whether your slice is cheap or expensive relative to
  everyone else. For headcounts and totals it compares *shares*, so the bars
  stay readable.
- **Recent views** remembers where you've been — click any entry to jump back.
  Your filters and history are remembered on this computer even if you reload
  the page.

### Honest caveats

- **The loss ratio is arithmetic, not a verdict.** Premiums in this dataset were
  reconstructed by a formula (200 + 0.01 × deductible + tier rate × annual cost),
  which reproduces 99.997% of premiums exactly. So the portfolio's 5.18× loss
  ratio follows from that formula — it is not evidence that pricing failed.
- **Group patterns, not people.** Everything here describes groups of members.
  It is useful for spotting where money and illness concentrate — it must never
  be used to judge or price an individual person.
- **A snapshot, not a forecast.** The data covers one policy year; it shows what
  happened, not what will happen.
"""


def _dictionary_rows() -> list[list[str]]:
    """Plain-language data dictionary for the About tab, from schema.json."""
    keep = (
        set(_FILTERABLE)
        | set(_GROUP_CHOICES)
        | {
            "Annual Medical Cost",
            "Annual Premium",
            "Income",
            "Age",
            "BMI",
            "Is High Risk",
            "Risk Score",
            "Hospitalizations in Last 3 Years",
            "Medication Count",
        }
    )
    rows = []
    for c in schema_registry()["columns"]:
        if c["name"] in keep:
            rows.append([c["name"], c.get("role", ""), c.get("description", "")])
    return rows


# --------------------------------------------------------------------- #
# App construction                                                      #
# --------------------------------------------------------------------- #


def build_explorer() -> gr.Blocks:
    """Construct the Blocks app (mounted by main.py — never .launch()ed).

    Theme and css are app-level in Gradio 6: main.py passes EXPLORER_THEME /
    EXPLORER_CSS to gr.mount_gradio_app.
    """
    metric_choices = [(label, key) for key, (_, _, label) in _BUILD_METRICS.items()]
    filter_choices = {col: _distinct_values(col) for col in _FILTERABLE}

    with gr.Blocks(title="Portfolio Slice Explorer") as demo:
        state = gr.State({"history": [], "suppress_until": 0.0})
        browser = gr.BrowserState(default_value={}, storage_key="slice-explorer-v1")

        with gr.Tabs():
            # -------------------------------------------------- Explorer
            with gr.Tab("Explorer"):
                gr.HTML(
                    "<div class='x-kicker'>Interactive exploration</div>"
                    "<div class='x-title'>Portfolio Slice Explorer</div>"
                    "<div class='x-sub'>Ask your own questions of all 96,639 members. "
                    "Every number is computed live from the data by Python — "
                    "no AI involved on this page.</div>"
                )
                with gr.Row():
                    # Filter rail
                    with gr.Column(scale=1, min_width=240, elem_classes=["filter-rail"]):
                        gr.HTML("<div class='rail-title'>Filters</div>")
                        filter_dds = {}
                        for col in _FILTERABLE:
                            filter_dds[col] = gr.Dropdown(
                                choices=[("All", "")]
                                + [(v, v) for v in filter_choices[col]],
                                value="",
                                label=col,
                            )
                        clear_btn = gr.Button("Clear all filters", size="sm")
                        gr.HTML("<div class='rail-title'>Recent views</div>")
                        history_ds = gr.Dataset(
                            components=[gr.Textbox(visible=False)],
                            samples=[],
                            type="index",
                            label=None,
                            show_label=False,
                            samples_per_page=_HISTORY_CAP,
                            container=False,
                        )
                        clear_hist_btn = gr.Button("Clear history", size="sm", variant="secondary")

                    # Main panel
                    with gr.Column(scale=3):
                        kpi_html = gr.HTML()
                        with gr.Row():
                            metric_dd = gr.Dropdown(
                                choices=metric_choices,
                                value=_DEFAULTS["metric"],
                                label="What to measure",
                            )
                            group_dd = gr.Dropdown(
                                choices=_GROUP_CHOICES,
                                value=_DEFAULTS["group_by"],
                                label="Split it by",
                            )
                        with gr.Row():
                            chart_radio = gr.Radio(
                                choices=_CHART_TYPES,
                                value=_DEFAULTS["chart_type"],
                                label="Chart style",
                            )
                        with gr.Row():
                            compare_chk = gr.Checkbox(
                                value=_DEFAULTS["compare"],
                                label="Compare with the whole book",
                            )
                            topn_slider = gr.Slider(
                                minimum=3, maximum=25, step=1,
                                value=_DEFAULTS["top_n"],
                                label="Bars to show (bars & donut)",
                            )
                        plot = gr.Plot()
                        readout = gr.Markdown()
                        # Callable value + inputs: re-runs download_csv on
                        # every click with the current control values.
                        download = gr.DownloadButton(
                            "Download this table as CSV",
                            size="sm",
                            variant="secondary",
                        )

            # ---------------------------------------------- About this data
            with gr.Tab("About this data"):
                gr.Markdown(_ABOUT_MD)
                gr.HTML("<div class='rail-title'>Data dictionary (key columns)</div>")
                gr.DataFrame(
                    headers=["Column", "Role", "What it means"],
                    value=_dictionary_rows(),
                    interactive=False,
                    wrap=True,
                )

        # ------------------------------------------------------ wiring
        controls = [
            *[filter_dds[c] for c in _FILTERABLE],
            metric_dd,
            group_dd,
            chart_radio,
            compare_chk,
            topn_slider,
        ]

        def _controls_dict(vals: list) -> dict:
            d = dict(zip(_FILTERABLE, vals[: len(_FILTERABLE)], strict=True))
            d.update(
                {
                    "metric": vals[8],
                    "group_by": vals[9],
                    "chart_type": vals[10],
                    "compare": bool(vals[11]),
                    "top_n": int(vals[12]),
                }
            )
            pairs = [f"{c}={v}" for c, v in d.items() if c in _FILTERABLE and v]
            d["_filters_str"] = ";".join(pairs)
            return d

        def _render(controls_d: dict):
            fig = _make_figure(
                controls_d["metric"],
                controls_d["group_by"],
                controls_d["chart_type"],
                controls_d["compare"],
                controls_d["top_n"],
                controls_d["_filters_str"],
            )
            _, n = _slice_rows(
                controls_d["metric"], controls_d["group_by"], controls_d["_filters_str"]
            )
            return (
                fig,
                _kpi_html(controls_d["_filters_str"]),
                _readout(n, controls_d["_filters_str"]),
                n,
            )

        def update(*args):
            *vals, state = args
            if time.time() < float(state.get("suppress_until", 0.0)):
                return (gr.skip(),) * 6
            try:
                d = _controls_dict(vals)
                fig, kpis, readout_md, n = _render(d)
                state = _record(state, d, n)
                payload = {
                    "controls": {k: v for k, v in d.items() if not k.startswith("_")},
                    "history": state["history"],
                }
                return (
                    fig,
                    kpis,
                    readout_md,
                    gr.Dataset(samples=_samples(state["history"])),
                    state,
                    payload,
                )
            except Exception as e:  # noqa: BLE001 - surfaced in the UI
                empty = go.Figure()
                empty.update_layout(height=440)
                return (
                    empty,
                    gr.skip(),
                    f"**Query failed:** {e}",
                    gr.skip(),
                    gr.skip(),
                    gr.skip(),
                )

        def restore(idx, state):
            history = state.get("history", [])
            if not history:
                return (gr.skip(),) * 20
            entry = history[len(history) - 1 - int(idx)]  # shown newest-first
            c = entry["controls"]
            state["suppress_until"] = time.time() + _SUPPRESS_S
            d = _controls_dict(
                [c.get(col, "") for col in _FILTERABLE]
                + [
                    c.get("metric", _DEFAULTS["metric"]),
                    c.get("group_by", _DEFAULTS["group_by"]),
                    c.get("chart_type", _DEFAULTS["chart_type"]),
                    c.get("compare", _DEFAULTS["compare"]),
                    c.get("top_n", _DEFAULTS["top_n"]),
                ]
            )
            try:
                fig, kpis, readout_md, _n = _render(d)
            except Exception as e:  # noqa: BLE001
                fig = go.Figure()
                kpis, readout_md = gr.skip(), f"**Query failed:** {e}"
            vals = [
                d[col] for col in _FILTERABLE
            ] + [d["metric"], d["group_by"], d["chart_type"], d["compare"], d["top_n"]]
            return (
                *vals,
                fig,
                kpis,
                readout_md,
                gr.skip(),  # history list unchanged
                state,
                {"controls": entry["controls"], "history": state["history"]},
            )

        def load(saved, state):
            saved = saved if isinstance(saved, dict) else {}
            c = saved.get("controls", {})
            state = {"history": saved.get("history", [])}
            state["suppress_until"] = time.time() + _SUPPRESS_S
            vals = [
                c.get(col, "") if c.get(col, "") in filter_choices[col] else ""
                for col in _FILTERABLE
            ]
            vals += [
                c.get("metric") if c.get("metric") in _BUILD_METRICS else _DEFAULTS["metric"],
                c.get("group_by") if c.get("group_by") in _GROUP_CHOICES else _DEFAULTS["group_by"],
                c.get("chart_type") if c.get("chart_type") in {v for _, v in _CHART_TYPES} else _DEFAULTS["chart_type"],
                bool(c.get("compare", _DEFAULTS["compare"])),
                int(c.get("top_n", _DEFAULTS["top_n"])),
            ]
            d = _controls_dict(vals)
            try:
                fig, kpis, readout_md, _n = _render(d)
            except Exception as e:  # noqa: BLE001
                fig = go.Figure()
                kpis, readout_md = gr.skip(), f"**Query failed:** {e}"
            return (
                *vals,
                fig,
                kpis,
                readout_md,
                gr.Dataset(samples=_samples(state["history"])),
                state,
            )

        def clear_filters(state, *vals):
            # Keep the current measure/split/style; drop only the 8 filters.
            d = _controls_dict([""] * len(_FILTERABLE) + list(vals))
            state["suppress_until"] = time.time() + _SUPPRESS_S
            fig, kpis, readout_md, _n = _render(d)
            payload = {
                "controls": {k: v for k, v in d.items() if not k.startswith("_")},
                "history": state["history"],
            }
            return (
                *([""] * len(_FILTERABLE)),
                fig,
                kpis,
                readout_md,
                gr.skip(),
                state,
                payload,
            )

        def clear_history(state):
            state["history"] = []
            return gr.Dataset(samples=[]), state, {"controls": {}, "history": []}

        def download_csv(*vals):
            d = _controls_dict(list(vals))
            rows, _ = _slice_rows(d["metric"], d["group_by"], d["_filters_str"])
            metric_label = _BUILD_METRICS[d["metric"]][2]
            fd, path = tempfile.mkstemp(prefix="slice_", suffix=".csv")
            os.close(fd)  # Windows: release the handle before csv re-opens it
            with open(path, "w", newline="", encoding="utf-8") as f:
                w = csv.writer(f)
                w.writerow([d["group_by"], metric_label])
                w.writerows([[str(b), float(v)] for b, v in rows])
            return path

        update_inputs = [*controls, state]
        update_outputs = [plot, kpi_html, readout, history_ds, state, browser]
        for ctrl in controls:
            ctrl.change(update, inputs=update_inputs, outputs=update_outputs)

        history_ds.select(
            restore,
            inputs=[history_ds, state],
            outputs=[*controls, plot, kpi_html, readout, history_ds, state, browser],
        )
        clear_btn.click(
            clear_filters,
            inputs=[state, metric_dd, group_dd, chart_radio, compare_chk, topn_slider],
            outputs=[
                *[filter_dds[c] for c in _FILTERABLE],
                plot, kpi_html, readout, history_ds, state, browser,
            ],
        )
        clear_hist_btn.click(
            clear_history, inputs=[state], outputs=[history_ds, state, browser]
        )
        download.click(download_csv, inputs=controls, outputs=download)
        demo.load(
            load,
            inputs=[browser, state],
            outputs=[*controls, plot, kpi_html, readout, history_ds, state],
        )

    return demo
