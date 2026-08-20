"""Model toolkit: live scoring with the renewal-legal production models.

Models (joblib-compressed pickles, trained on scikit-learn 1.9.0 / pandas 3.0.5
— exact pins in pyproject.toml; see data/meta/models.json). The pipelines embed
engineered features via a FunctionTransformer that references the top-level
`model_features` module — agent/model_features.py must stay importable or
joblib.load fails (see AGENTS.md):
  - costA_renewal_gamma        expected annual medical cost (Gamma regression,
                               monotonic constraints)
  - costQ_p90                  p90 "bad-year" cost (quantile GBM)
  - riskB_renewal_calibrated   P(cost > p90 threshold) — isotonic-calibrated GBM,
                               operating threshold 0.235 at 10% capacity

score_member accepts the ~10 inputs a person would volunteer in conversation
and fills the remaining renewal features with portfolio medians/modes,
disclosing every assumption. Only renewal-legal models are used for what-if
scoring (per models.json recommended_for / renewal_legal flags).
"""
import json
from functools import lru_cache
from typing import List, Optional

import joblib
import pandas as pd
from agno.tools import Toolkit

from ..config import MODELS_DIR, PARQUET_PATH, models_registry

CONDITION_FLAGS = [
    "Hypertension",
    "Diabetes",
    "Asthma",
    "COPD",
    "Cardiovascular Disease",
    "Cancer History",
    "Kidney Disease",
    "Liver Disease",
    "Arthritis",
    "Mental Health Condition",
]

_RENEWAL_MODELS = {
    "cost": "costA_renewal_gamma",
    "p90": "costQ_p90",
    "risk": "riskB_renewal_calibrated",
}


@lru_cache(maxsize=1)
def _registry_entry(name: str) -> dict:
    return next(m for m in models_registry()["models"] if m["model_name"] == name)


@lru_cache(maxsize=1)
def _features() -> list[str]:
    return _registry_entry("costA_renewal_gamma")["features"]


@lru_cache(maxsize=1)
def _models() -> dict:
    return {
        key: joblib.load(MODELS_DIR / f"{name}.pkl")
        for key, name in _RENEWAL_MODELS.items()
    }


@lru_cache(maxsize=1)
def _portfolio_defaults() -> dict:
    """Median (numeric) / mode (categorical) for every renewal feature."""
    df = pd.read_parquet(PARQUET_PATH, columns=_features())
    defaults = {}
    for col in _features():
        s = df[col]
        if pd.api.types.is_numeric_dtype(s) and s.nunique() > 15:
            defaults[col] = float(s.median())
        else:
            mode = s.mode()
            v = mode.iloc[0]
            defaults[col] = v.item() if hasattr(v, "item") else v
    return defaults


class ModelTools(Toolkit):
    """Live member scoring with the production models."""

    def __init__(self, **kwargs):
        super().__init__(
            name="model_tools",
            tools=[self.score_member, self.list_model_cards],
            **kwargs,
        )

    def score_member(
        self,
        age: int,
        sex: Optional[str] = None,
        smoker_status: Optional[str] = None,
        conditions: Optional[List[str]] = None,
        bmi: Optional[float] = None,
        income: Optional[float] = None,
        region: Optional[str] = None,
        network_tier: Optional[str] = None,
        plan_type: Optional[str] = None,
        hospitalizations_last_3yrs: Optional[int] = None,
        medication_count: Optional[int] = None,
    ) -> str:
        """Score a hypothetical member with the renewal-legal production models.

        Use for what-if questions ("what would a 45-year-old smoker with
        hypertension cost?"). Only age is required; every unspecified input is
        filled with the portfolio median/mode and disclosed in the response.

        Args:
            age: Member age in years (9-100 in this portfolio).
            sex: Female | Male | Other.
            smoker_status: Never | Former | Current.
            conditions: Diagnosed chronic conditions, any of: Hypertension,
                Diabetes, Asthma, COPD, Cardiovascular Disease, Cancer History,
                Kidney Disease, Liver Disease, Arthritis, Mental Health Condition.
            bmi: Body mass index (portfolio range 12-50.4, median 27).
            income: Annual income (median 36,300).
            region: South | North | East | West | Central (Kenya geo zones).
            network_tier: Bronze | Silver | Gold | Platinum.
            plan_type: PPO | HMO | EPO | POS.
            hospitalizations_last_3yrs: Inpatient admissions in 36 months (0-3).
            medication_count: Active prescriptions (0-11).

        Returns:
            JSON: expected_annual_cost, bad_year_p90_cost, high_cost_probability,
            flagged_for_care_management (prob >= 0.235 operating threshold),
            inputs_used, assumed_inputs, and the model guardrails. Present the
            numbers with the caveats — these are group-level statistical
            estimates, never individual pricing/underwriting decisions.
        """
        conditions = conditions or []
        unknown = [c for c in conditions if c.lower() not in {f.lower() for f in CONDITION_FLAGS}]
        if unknown:
            return json.dumps({"error": f"unknown conditions {unknown}", "valid": CONDITION_FLAGS})

        defaults = _portfolio_defaults()
        row = dict(defaults)
        given: dict = {"Age": age}

        def _norm(value: str, col: str) -> str:
            """Case-insensitive match against real category values."""
            valid = {str(v["value"]) for v in _col_values(col)}
            match = next((v for v in valid if v.lower() == value.strip().lower()), None)
            if match is None:
                raise ValueError(f"'{value}' is not valid for {col}. Valid: {sorted(valid)}")
            return match

        try:
            if sex:
                given["Sex"] = _norm(sex, "Sex")
            if smoker_status:
                given["Smoker Status"] = _norm(smoker_status, "Smoker Status")
            if region:
                given["Region"] = _norm(region, "Region")
            if network_tier:
                given["Network Tier"] = _norm(network_tier, "Network Tier")
            if plan_type:
                given["Plan Type"] = _norm(plan_type, "Plan Type")
        except ValueError as e:
            return json.dumps({"error": str(e)})
        if bmi is not None:
            given["BMI"] = float(bmi)
        if income is not None:
            given["Income"] = float(income)
        if hospitalizations_last_3yrs is not None:
            given["Hospitalizations in Last 3 Years"] = int(hospitalizations_last_3yrs)
            # keep bed-days coherent: 0 admissions -> 0 days
            if int(hospitalizations_last_3yrs) == 0:
                given["Days Hospitalized in Last 3 Years"] = 0
        if medication_count is not None:
            given["Medication Count"] = int(medication_count)

        if conditions:
            for flag in CONDITION_FLAGS:
                given[flag] = 0
            for c in conditions:
                flag = next(f for f in CONDITION_FLAGS if f.lower() == c.lower())
                given[flag] = 1
            given["Chronic Conditions Count"] = len(conditions)

        row.update(given)
        assumed = [f for f in _features() if f not in given]
        X = pd.DataFrame([{f: row[f] for f in _features()}])

        models = _models()
        expected = float(models["cost"].predict(X)[0])
        p90 = float(models["p90"].predict(X)[0])
        proba = float(models["risk"].predict_proba(X)[0, 1])
        threshold = _registry_entry("riskB_renewal_calibrated")["operating_threshold"]

        return json.dumps(
            {
                "expected_annual_cost": round(expected, 2),
                "bad_year_p90_cost": round(p90, 2),
                "high_cost_probability": round(proba, 4),
                "flagged_for_care_management": bool(proba >= threshold),
                "operating_threshold": round(threshold, 3),
                "portfolio_context": {
                    "median_member_cost": 2102.51,
                    "p90_cost_threshold": 6270.16,
                },
                "inputs_given": given,
                "assumed_inputs": assumed,
                "models_used": list(_RENEWAL_MODELS.values()),
                "guardrails": (
                    "Renewal-legal, group-level statistical estimates. NOT for "
                    "individual pricing, underwriting, or any decision that "
                    "disadvantages a member. Cost model R^2 ~ 0.165 (monotonic); "
                    "risk model ROC AUC ~ 0.76 (calibrated)."
                ),
            }
        )

    def list_model_cards(self) -> str:
        """Summarize the 5 production models: purpose, metrics, intended use,
        and explicit not-for guardrails. Use when asked how the models work or
        which model answers which question.

        Returns:
            JSON list of model cards from the audited registry.
        """
        cards = []
        for m in models_registry()["models"]:
            cards.append(
                {
                    "model_name": m["model_name"],
                    "task": m["task"],
                    "target": m["target"],
                    "metrics": m["metrics"],
                    "intended_use": m["intended_use"],
                    "not_for": m["not_for"],
                    "renewal_legal": m["renewal_legal"],
                    "recommended_for": m["recommended_for"],
                }
            )
        return json.dumps(cards)


def _col_values(col: str) -> list[dict]:
    from ..config import schema_registry

    entry = next(c for c in schema_registry()["columns"] if c["name"] == col)
    return entry.get("values", [])
