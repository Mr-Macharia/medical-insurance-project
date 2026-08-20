# 01 — Data Dictionary

> **Source:** Kaggle public health-insurance dataset  
> **Shape:** 100,000 rows x 54 columns, granularity 1 row = 1 member-year  
> **Stage:** Documentation only. No value is modified on this page  
> **Companion:** [02 — Observation](02_observation.md)

---


## 1. Integrity of the raw file

Four identity checks, run before anything was touched.

| Check | Result |
|:---|---:|
| Rows | 100,000 |
| Unique member ids | 100,000 |
| Fully duplicated rows | 0 |
| `chronic_count` vs the sum of its ten flags | 0 mismatches |

The grain is confirmed: one row is one member for one year, so every later average treats each row
as one member-year of exposure.

## 2. Two fields that carry no independent information

| Identity | Largest absolute gap |
|:---|---:|
| `monthly_premium` vs `annual_premium / 12` | 0.06 |
| `total_claims_paid` vs `claims_count x avg_claim_amount` | 0.000000000015 |

Both reconcile to rounding error. Neither field adds anything to the two it is derived from, and
this is the first sign of the pattern that section 4 pursues in full.

## 3. Column profile

|  | dtype | missing | missing % | distinct |
|:---|:---|---:|---:|---:|
| person_id | int64 | 0 | 0.00 | 100000 |
| age | int64 | 0 | 0.00 | 101 |
| sex | str | 0 | 0.00 | 3 |
| region | str | 0 | 0.00 | 5 |
| urban_rural | str | 0 | 0.00 | 3 |
| income | float64 | 0 | 0.00 | 2987 |
| education | str | 0 | 0.00 | 6 |
| marital_status | str | 0 | 0.00 | 4 |
| employment_status | str | 0 | 0.00 | 4 |
| household_size | int64 | 0 | 0.00 | 9 |
| dependents | int64 | 0 | 0.00 | 8 |
| bmi | float64 | 0 | 0.00 | 340 |
| smoker | str | 0 | 0.00 | 3 |
| alcohol_freq | str | 30083 | 30.08 | 4 |
| visits_last_year | int64 | 0 | 0.00 | 22 |
| hospitalizations_last_3yrs | int64 | 0 | 0.00 | 4 |
| days_hospitalized_last_3yrs | int64 | 0 | 0.00 | 16 |
| medication_count | int64 | 0 | 0.00 | 12 |
| systolic_bp | float64 | 0 | 0.00 | 119 |
| diastolic_bp | float64 | 0 | 0.00 | 72 |
| ldl | float64 | 0 | 0.00 | 1881 |
| hba1c | float64 | 0 | 0.00 | 732 |
| plan_type | str | 0 | 0.00 | 4 |
| network_tier | str | 0 | 0.00 | 4 |
| deductible | int64 | 0 | 0.00 | 4 |
| copay | int64 | 0 | 0.00 | 4 |
| policy_term_years | int64 | 0 | 0.00 | 10 |
| policy_changes_last_2yrs | int64 | 0 | 0.00 | 3 |
| provider_quality | float64 | 0 | 0.00 | 350 |
| risk_score | float64 | 0 | 0.00 | 92 |
| annual_medical_cost | float64 | 0 | 0.00 | 91299 |
| annual_premium | float64 | 0 | 0.00 | 55538 |
| monthly_premium | float64 | 0 | 0.00 | 12339 |
| claims_count | int64 | 0 | 0.00 | 22 |
| avg_claim_amount | float64 | 0 | 0.00 | 53071 |
| total_claims_paid | float64 | 0 | 0.00 | 56650 |
| chronic_count | int64 | 0 | 0.00 | 7 |
| hypertension | int64 | 0 | 0.00 | 2 |
| diabetes | int64 | 0 | 0.00 | 2 |
| asthma | int64 | 0 | 0.00 | 2 |
| copd | int64 | 0 | 0.00 | 2 |
| cardiovascular_disease | int64 | 0 | 0.00 | 2 |
| cancer_history | int64 | 0 | 0.00 | 2 |
| kidney_disease | int64 | 0 | 0.00 | 2 |
| liver_disease | int64 | 0 | 0.00 | 2 |
| arthritis | int64 | 0 | 0.00 | 2 |
| mental_health | int64 | 0 | 0.00 | 2 |
| proc_imaging_count | int64 | 0 | 0.00 | 8 |
| proc_surgery_count | int64 | 0 | 0.00 | 7 |
| proc_physio_count | int64 | 0 | 0.00 | 8 |
| proc_consult_count | int64 | 0 | 0.00 | 8 |
| proc_lab_count | int64 | 0 | 0.00 | 8 |
| is_high_risk | int64 | 0 | 0.00 | 2 |
| had_major_procedure | int64 | 0 | 0.00 | 2 |

## 4. Two fields flagged on sight

| Field | Observation | Where it is resolved |
|:---|:---|:---|
| `age` | 165 members recorded at age 0 | [02 — Observation](02_observation.md) §3 |
| `alcohol_freq` | 30,083 members with no value recorded | [02 — Observation](02_observation.md) §5 |

## 5. Who uses what

| Code | Stakeholder | Typical decision |
|:---|:---|:---|
| UW | Underwriting & Risk Selection | Assess member risk, review eligibility |
| ACT | Actuarial / Pricing | Claims, frequency, severity, adequacy |
| CLM | Claims Operations | Process and control claims |
| CM | Care Management | Which members to enrol in a programme |
| NET | Network Operations | Provider contracting and geography |
| PROD | Product | Benefit design and the tier ladder |
| FIN / RE | Finance & Reinsurance | Revenue, cost, catastrophic exposure |

## 6. Modelling roles, recorded before any model was fitted

| Objective | Target | Fields requiring a leakage review |
|:---|:---|:---|
| Expected cost | `annual_medical_cost` | Premium fields, claims-paid fields, `risk_score` |
| High-cost risk | Top decile of `annual_medical_cost` | The above, plus any field recorded in the same year |
| Charged premium | **No model** | Premium is suspected of being computed from cost |

> **Governance note.** `person_id` is never a predictor and a target is never an input. Feature
> selection also depends on *when* a prediction is made: a field present in the file is not
> necessarily available at the moment somebody needs the answer. That distinction removes eight
> further fields in [06 — Modelling](06_modelling.md).
