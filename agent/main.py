"""
Example for serving you Agno agent as an AG-UI server
"""

import json
from pathlib import Path

import gradio as gr
from dotenv import load_dotenv
from pydantic import BaseModel
from agno.os import AgentOS
from agno.os.interfaces.agui import AGUI

# pyrefly: ignore [missing-import]
from src.agent import agent
from src.tools.charts import build_chart_spec, count_members
from gradio_explorer import EXPLORER_CSS, EXPLORER_THEME, build_explorer

load_dotenv()

# Build AgentOS and extract the app for serving
agent_os = AgentOS(agents=[agent], interfaces=[AGUI(agent=agent)])
app = agent_os.get_app()

# Self-serve slice explorer (Gradio) lives inside the same FastAPI process —
# one server, one port. The Next.js dashboard embeds it via iframe. In Gradio 6
# theme/css are app-level: they go to mount_gradio_app, not gr.Blocks.
app = gr.mount_gradio_app(
    app,
    build_explorer(),
    path="/gradio",
    root_path="/gradio",
    theme=EXPLORER_THEME,
    css=EXPLORER_CSS,
    footer_links=[],  # embedded in an iframe — keep the chrome minimal
)


@app.get("/health")
async def health():
    return {"status": "ok"}


class SliceChartRequest(BaseModel):
    metric: str
    group_by: str
    filters: str = ""  # 'Column=value;...' — same contract as the agent tool
    title: str = ""


@app.post("/slice-chart")
def slice_chart(req: SliceChartRequest):
    """Deterministic filtered chart for the dashboard's Live Slice Explorer.

    No LLM in the loop: the UI sends the current filter slice, we re-query
    DuckDB and return a fresh Plotly spec plus the slice's member count.
    """
    spec = json.loads(build_chart_spec(req.metric, req.group_by, req.filters, req.title))
    if "error" in spec:
        return {"error": spec["error"]}
    return {
        "spec": spec,
        "members": count_members(req.filters),
        "total_members": count_members(""),
    }


if __name__ == "__main__":
    # reload=True is a demo-day liability: uvicorn's statreload watcher scans
    # every .py under .venv on each tick and has crashed this machine with
    # WinError 1450 (insufficient system resources), killing in-flight runs
    # ("RUN_ERROR: This operation was aborted" client-side). Keep it off.
    agent_os.serve(app="main:app", port=8000, reload=False)
