"""Frontend tools: executed in the browser by the Next.js app, not here.

Keep this list minimal — every frontend tool is a potential demo-day failure
mode. The handlers live in src/components/app-shell.tsx.
"""
from agno.tools import tool


@tool(external_execution=True)
def navigate_to(page: str, section: str = ""):
    """
    Navigate the user's browser to a page of the site. Use when the user asks
    to be shown something that lives on a specific page (e.g. "take me to the
    dashboard") or when a chart/report you're discussing lives there.

    Args:
        page: One of: overview, story, dashboard, report, notebook, playground.
        section: Optional section/chapter anchor within the page (e.g. a story
            chapter number like "1"-"4", or a chart id on the dashboard).
    """
