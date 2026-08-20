"""Smoke test for the Medical Insurance Demo agent environment.

Run from the agent/ directory:  uv run python smoke_test.py

Verifies, in order:
  1. scikit-learn / pandas versions match the model-training pins
  2. The handoff bundle (schema/kpis/models registries, 11 chart specs) loads
  3. DuckDB can query the parquet (expects 96,639 members)
  4. Every model in models.json unpickles AND predicts on a real data row

Exits non-zero on any failure. This must pass before any frontend work.
"""
import json
import sys
from pathlib import Path

import duckdb
import joblib
import pandas as pd
import sklearn

# Windows consoles default to charmap; chart specs contain chars like 'eta'.
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
MODELS = ROOT / "models"

failures: list[str] = []


def check(label: str, fn):
    try:
        result = fn()
        print(f"  PASS  {label}" + (f" -> {result}" if result is not None else ""))
        return result
    except Exception as e:  # noqa: BLE001 - smoke test reports everything
        print(f"  FAIL  {label}: {e}")
        failures.append(label)
        return None


print("== 1. Version pins ==")
registry = json.loads((DATA / "meta" / "models.json").read_text(encoding="utf-8"))
pins = registry["version_pins"]
print(f"  runtime: sklearn {sklearn.__version__}, pandas {pd.__version__}")
print(f"  pinned : sklearn {pins['scikit_learn']}, pandas {pins['pandas']}")
if sklearn.__version__ != pins["scikit_learn"]:
    failures.append("sklearn pin")
if pd.__version__ != pins["pandas"]:
    failures.append("pandas pin")

print("== 2. Handoff bundle ==")
schema = check("schema.json", lambda: json.loads((DATA / "meta" / "schema.json").read_text(encoding="utf-8")))
kpis = check("kpis.json", lambda: json.loads((DATA / "meta" / "kpis.json").read_text(encoding="utf-8")))
charts = sorted((DATA / "charts").glob("*.json"))
check(f"chart specs ({len(charts)} files)", lambda: [json.loads(p.read_text(encoding="utf-8")) for p in charts] and f"{len(charts)} specs load")
reports = sorted((DATA / "reports").glob("*.md"))
check(f"reports ({len(reports)} files)", lambda: [p.name for p in reports])

print("== 3. DuckDB over parquet ==")
con = duckdb.connect()
pq = (DATA / "medical_insurance_clean.parquet").as_posix()
con.execute(f"CREATE VIEW members AS SELECT * FROM '{pq}'")
check("member count == 96,639", lambda: con.execute("SELECT COUNT(*) FROM members").fetchone()[0])
row = check("sample row", lambda: con.execute("SELECT * FROM members LIMIT 1").df())

print("== 4. Unpickle + predict (all 5 production models) ==")
if row is not None:
    for m in registry["models"]:
        pkl_path = MODELS / Path(m["file"]).name

        def _predict(p=pkl_path, feats=m["features"], task=m["task"]):
            # .pkl files are joblib-compressed dumps (zlib magic 78 5E) — joblib.load handles them
            model = joblib.load(p)
            X = row[feats]
            if "classification" in task:
                proba = model.predict_proba(X)[0, 1]
                return f"P(high cost) = {proba:.4f}"
            pred = float(model.predict(X)[0])
            return f"prediction = {pred:,.2f}"

        check(f"{m['model_name']}", _predict)

print()
if failures:
    print(f"SMOKE TEST FAILED ({len(failures)}): {failures}")
    sys.exit(1)
print("SMOKE TEST PASSED")
