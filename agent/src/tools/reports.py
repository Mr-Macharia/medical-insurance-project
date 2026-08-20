"""Report toolkit: retrieval over the 4 audited analysis documents.

Deliberately infra-free: the corpus is four markdown files, so sections are
indexed by heading and ranked with token-overlap scoring (title-weighted).
No embeddings, no vector DB — nothing else to deploy or debug.

Documents:
  01_data_dictionary.md   column definitions, roles, stakeholder map
  02_data_observation.md  raw-data forensic audit (NOTE: contains stale
                          pre-cleaning numbers; 04_eda.md is authoritative)
  04_eda.md               the audited EDA — authoritative numbers
  04_eda_business.md      the decision brief (questions A-J, 10 decisions)
"""
import json
import re
from functools import lru_cache
from pathlib import Path

from agno.tools import Toolkit

from ..config import DATA_DIR

REPORTS_DIR = DATA_DIR / "reports"

_DOC_ORDER = [
    "01_data_dictionary.md",
    "02_data_observation.md",
    "04_eda.md",
    "04_eda_business.md",
]

_WORD_RE = re.compile(r"[a-z0-9]+")
_HEADING_RE = re.compile(r"^(#{1,3})\s+(.*)$")


@lru_cache(maxsize=1)
def _sections() -> list[dict]:
    """Split each report into heading-anchored sections."""
    sections: list[dict] = []
    for doc in _DOC_ORDER:
        path = REPORTS_DIR / doc
        if not path.exists():
            continue
        lines = path.read_text(encoding="utf-8").splitlines()
        current_title, current_lines = "Introduction", []
        idx = 0

        def flush():
            nonlocal idx
            text = "\n".join(current_lines).strip()
            if text or current_title != "Introduction":
                sections.append(
                    {
                        "id": f"{doc.replace('.md', '')}#{idx}",
                        "doc": doc,
                        "title": current_title.strip(),
                        "text": text,
                    }
                )
                idx += 1

        for line in lines:
            m = _HEADING_RE.match(line)
            if m:
                flush()
                current_title, current_lines = m.group(2), []
            else:
                current_lines.append(line)
        flush()
    return sections


def _tokens(s: str) -> list[str]:
    return _WORD_RE.findall(s.lower())


class ReportTools(Toolkit):
    """Search and read the audited analysis reports."""

    def __init__(self, **kwargs):
        super().__init__(
            name="report_tools",
            tools=[self.list_report_sections, self.search_reports, self.read_report_section],
            **kwargs,
        )

    def list_report_sections(self) -> str:
        """List the table of contents of the 4 analysis reports.

        Returns:
            JSON: doc -> [section titles]. Use to orient before reading.
        """
        toc: dict[str, list[str]] = {}
        for s in _sections():
            toc.setdefault(s["doc"], []).append(s["title"])
        return json.dumps(toc)

    def search_reports(self, query: str, max_results: int = 3) -> str:
        """Keyword-search the reports' sections (e.g. 'care management',
        'premium formula', 'affordability', 'leakage', 'model calibration').

        Args:
            query: What to look for, in plain words.
            max_results: How many sections to return (default 3).

        Returns:
            JSON list of {id, doc, title, excerpt, score}. Follow up with
            read_report_section(id) for the full text of the best hit.
        """
        q = _tokens(query)
        if not q:
            return json.dumps({"error": "empty query"})
        scored = []
        for s in _sections():
            title_tokens = _tokens(s["title"])
            text_tokens = _tokens(s["text"][:6000])
            score = sum(3 * title_tokens.count(t) + text_tokens.count(t) for t in q)
            if score > 0:
                scored.append((score, s))
        scored.sort(key=lambda x: -x[0])
        return json.dumps(
            [
                {
                    "id": s["id"],
                    "doc": s["doc"],
                    "title": s["title"],
                    "excerpt": s["text"][:500],
                    "score": score,
                }
                for score, s in scored[:max_results]
            ]
        )

    def read_report_section(self, section_id: str) -> str:
        """Read one report section in full (truncated to ~4000 chars).

        Args:
            section_id: An id from search_reports or list position from the TOC,
                e.g. '04_eda#12'.

        Returns:
            JSON with doc, title and the section text. Quote numbers exactly.
        """
        for s in _sections():
            if s["id"] == section_id:
                return json.dumps(
                    {"doc": s["doc"], "title": s["title"], "text": s["text"][:4000]}
                )
        return json.dumps({"error": f"no section '{section_id}'"})
