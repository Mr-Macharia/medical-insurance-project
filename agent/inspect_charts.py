"""Inspect chart specs for axis configs that break plotly.js setScale."""
import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")


def desc(v):
    if isinstance(v, dict) and "bdata" in v:
        return f"bdata:{v.get('dtype')}"
    if isinstance(v, list):
        nulls = sum(1 for x in v if x is None)
        types = {type(x).__name__ for x in v[:80] if x is not None}
        return f"list[{len(v)}] nulls={nulls} types={sorted(types)[:4]}"
    if v is None:
        return "ABSENT"
    return type(v).__name__


for p in sorted(Path("data/charts").glob("*.json")):
    spec = json.loads(p.read_text(encoding="utf-8"))
    lay = spec.get("layout", {})
    print("=" * 24, p.name)
    for ax in ("xaxis", "yaxis", "xaxis2", "yaxis2"):
        if ax in lay:
            cfg = lay[ax]
            keep = {
                k: cfg[k]
                for k in ("type", "range", "autorange", "rangemode", "tickmode", "tickangle")
                if k in cfg
            }
            print("  ", ax, json.dumps(keep, default=str))
    for i, tr in enumerate(spec.get("data", [])):
        t = tr.get("type", "scatter")
        print(
            f"  trace{i} type={t} orientation={tr.get('orientation', '-')}"
            f" x={desc(tr.get('x'))} y={desc(tr.get('y'))}"
            f" text={desc(tr.get('text'))}"
        )
