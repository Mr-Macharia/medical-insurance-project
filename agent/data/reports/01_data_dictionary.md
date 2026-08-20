# 01 — Data Dictionary — `medical_insurance.csv`

> **Interview showcase for Britam | Observation & Data Dictionary**
> Source: `medical_insurance.csv` — 100,000 members × 54 columns (header + 100k rows). Granularity: **1 row = 1 person-year** (cross-sectional snapshot).
> Version: v02-executive-roles.

---

## 0. How to read this file

* **Purpose:** Define every column name in plain English + insurance meaning + who uses it at a health insurer like Britam.
* **Role Taxonomy:**
  - **`Core`**: Primary rating, risk-segmentation, and decision-making drivers. Central to main visuals and baseline models.
  - **`Supporting`**: Clinical depth, procedural mix, and lifestyle modifiers used for targeted sub-analyses.
  - **`Audit / Low-Priority`**: Data quality checks, consistency flags, and administrative fields not used in headline decision visuals.
  - **`Leakage / Derived`**: Fields with deterministic identities or synthetic derivation from outcomes (e.g. `risk_score`, `monthly_premium`, `total_claims_paid`). Isolated to prevent artificial model inflation.

### File-level facts (verified `bash` + `python3`)

| Fact | Value |
|------|-------|
| Rows | 100,000 ( + header = 100,001 lines, `wc -l`) |
| Columns | 54 (Raw) + 10 Engineered = 64 Cleaned |
| `person_id` | Unique key, `int64`, no nulls |
| Missing | Only `alcohol_freq` 30,083 / 30.08% null; other 53 cols 0% |
| Numeric ranges to note | `age` 0–100 (mean 47.5 — `0` is data-quality flag), `income` 1,100–1,061,800 (mean 49,874, right-skew, median 36,200), `bmi` 12.0–50.4 (mean 27.0), `risk_score` 0–1 (mean 0.52, median 0.505), `annual_medical_cost` 55.55–65,724.90 (mean 3,009, median 2,083), `annual_premium` 211.67–10,962.55 (mean 582, median 464), `claims_count` 0–23 (mean 1.6) |
| Identities checked | `monthly_premium * 12 == annual_premium` (corr 1.0), `total_claims_paid == claims_count * avg_claim_amount` (max diff 0.0), `annual_premium` generated from `annual_medical_cost` ($r=0.965$). |

### Stakeholder legend (who uses what)

| Code | Stakeholder | Typical decision |
|------|-------------|-------------------|
| UW | Underwriting & Risk Selection | Accept/rate/exclude, class assignment |
| ACT | Actuarial / Pricing & Reserving | Premium adequacy, loss ratio, frequency-severity decomposition |
| CLM | Claims Operations | Adjudication, fraud/waste, payment |
| CM | Care Management / Population Health | High-risk outreach, chronic program |
| NET | Provider Network & Contracting | Tiering, quality, reimbursement |
| PROD | Product & Distribution | Plan design, market segmentation, persistency |
| FIN/RE | Finance & Reinsurance | Profitability, capital, reinsurance cession |

---

## 1. Identifier (1 column)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 1 | `person_id` | int64 | **Audit** | 75722, 80185 | 0 | Member enrollment key | Join key; never a feature | Ops/IT, all | Drop before modeling |

---

## 2. Demographics & Socio-Economics (9 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 2 | `age` | int64 | **Core** | 52, 79, 0 | 0 | Age in years | Morbidity curve by life stage | UW, ACT, CM | Binned to `age_group_8`; `0` flagged |
| 3 | `sex` | str | **Core** | Female, Male, Other | 0 | Recorded sex/gender | Morbidity differences, fairness | UW, ACT | Female 49.2%, Male 48.8%, Other 2.0% |
| 4 | `region` | str | **Core** | South, North, East, West, Central | 0 | Kenya geo zone (proxy) | Geo-rating, disease burden | ACT, NET, PROD | Regional morbidity variance |
| 5 | `urban_rural` | str | **Core** | Urban, Suburban, Rural | 0 | Settlement type | Access, utilization pattern | ACT, NET, CM | Urban 60k, Suburban 25k, Rural 15k |
| 6 | `income` | float64 | **Core** | 22,700 / 36,200 | 0 | Annual income (KES/USD) | Affordability, plan choice | ACT, PROD | Key to `premium_to_income` |
| 7 | `education` | str | **Supporting** | Bachelors, HS, Masters | 0 | Highest attainment | Health literacy, SES | CM, PROD | Correlates with outpatient vs ER |
| 8 | `marital_status` | str | **Supporting** | Married, Single, Divorced, Widowed | 0 | Legal status | Household unit, adherence | UW, CM | Spousal support factor |
| 9 | `employment_status` | str | **Core** | Employed, Retired, Unemployed, Self-employed | 0 | Work status | Group vs individual scheme | UW, PROD, ACT | **Core corporate pitch segment** |
| 10 | `household_size` | int64 | **Supporting** | 1–8 | 0 | Persons in household | Family package sizing | ACT, PROD | Exposure unit |
| 11 | `dependents` | int64 | **Core** | 0–5 | 0 | Covered dependents | Dependent multiplier pricing | ACT, PROD | Family saturation curves |

---

## 3. Lifestyle Risk Factors (3 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 12 | `bmi` | float64 | **Supporting** | 27.4, mean 27.0 | 0 | Body mass index (kg/m²) | Obesity risk, metabolic load | UW, CM | Cutoff 30 for obesity |
| 13 | `smoker` | str | **Core** | Never, Former, Current | 0 | Smoking status | Morbidity loader, wellness rebate | UW, ACT, CM | Major cost multiplier |
| 14 | `alcohol_freq` | str | **Supporting** | Occasional, Weekly, Daily, Unknown | **30.08** | Drinking frequency | Lifestyle underwriting, liver risk | UW, CM | Imputed as category `Unknown` |

---

## 4. Clinical Vitals & Labs (5 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 15 | `systolic_bp` | float64 | **Supporting** | 121, 131 | 0 | Systolic blood pressure | HTN control, CV risk | UW, CM | Uncontrolled > 140 |
| 16 | `diastolic_bp` | float64 | **Supporting** | 76, 79 | 0 | Diastolic blood pressure | HTN control | UW, CM | Uncontrolled > 90 |
| 17 | `ldl` | float64 | **Supporting** | 123.8, 97.3 | 0 | LDL cholesterol mg/dL | Dyslipidemia, CV risk | UW, CM | Lipid management |
| 18 | `hba1c` | float64 | **Supporting** | 5.28, 4.82 | 0 | HbA1c % (glycemic) | Diabetes control / severity | UW, CM | Uncontrolled > 6.5 |
| 19 | `medication_count` | int64 | **Core** | 4, 3 | 0 | Active prescription count | Polypharmacy, chronic burden | CM, UW | MTM tipping point at 5+ |

---

## 5. Utilization History (3 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 20 | `visits_last_year` | int64 | **Core** | 2 | 0 | Outpatient visits, last 12m | Utilization intensity, access | CLM, CM, ACT | Primary outpatient metric |
| 21 | `hospitalizations_last_3yrs` | int64 | **Core** | 0, 1, 2+ | 0 | Inpatient admissions, 36m | Severe event frequency | CLM, ACT, CM | Inpatient tail predictor |
| 22 | `days_hospitalized_last_3yrs` | int64 | **Supporting** | 0, 5, 12 | 0 | Inpatient bed-days, 36m | Inpatient severity / ALOS | CLM, ACT | `los_per_admission` driver |

---

## 6. Chronic Condition Flags (11 columns: 1 count + 10 binaries)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 23 | `chronic_count` | int64 | **Core** | 0:46k, 1:37k, 2:13k, 3+:2.8k | 0 | Count of chronic conditions | Multi-morbidity score | CM, UW, ACT | Sum of 10 flags below |
| 24 | `hypertension` | int64 | **Core** | 0/1 | 0 | Diagnosed HTN | High prevalence cost driver | CM, UW | Primary workplace chronic disease |
| 25 | `diabetes` | int64 | **Core** | 0/1 | 0 | Diagnosed Diabetes | High cost, complications | CM, UW | Core DMP candidate |
| 26 | `asthma` | int64 | **Supporting** | 0/1 | 0 | Diagnosed Asthma | Respiratory utilization | CM | Paediatric & young adult |
| 27 | `copd` | int64 | **Supporting** | 0/1 | 0 | Diagnosed COPD | High severity, O2/rehab | CM | Smoking comorbidity |
| 28 | `cardiovascular_disease` | int64 | **Core** | 0/1 | 0 | CVD (CAD, HF, Stroke) | Catastrophic cost driver | UW, CM, RE | Major surgical driver |
| 29 | `cancer_history` | int64 | **Supporting** | 0/1 | 0 | Prior cancer history | High severity, reinsurance | UW, RE | Stop-loss attachment trigger |
| 30 | `kidney_disease` | int64 | **Supporting** | 0/1 | 0 | Chronic Kidney Disease | Dialysis cost, progression | CM, RE | Rare, high severity |
| 31 | `liver_disease` | int64 | **Supporting** | 0/1 | 0 | Diagnosed Liver disease | High cost, lifestyle related | UW, CM | Alcohol interaction |
| 32 | `arthritis` | int64 | **Supporting** | 0/1 | 0 | Diagnosed Arthritis | Musculoskeletal cost, physio | CM | High prevalence in older ages |
| 33 | `mental_health` | int64 | **Core** | 0/1 | 0 | Mental health condition | Behavioral health comorbidity | CM, PROD | Mind-body cost multiplier |

---

## 7. Procedure Mix (5 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 34 | `proc_imaging_count` | int64 | **Supporting** | 1, 0 | 0 | Imaging (CT/MRI/X-ray) | Diagnostic intensity | CLM, NET | Pre-auth candidate |
| 35 | `proc_surgery_count` | int64 | **Core** | 0, 1 | 0 | Surgical procedures | Inpatient severity marker | CLM, ACT | Direct link to tail cost |
| 36 | `proc_physio_count` | int64 | **Supporting** | 2, 1 | 0 | Physiotherapy sessions | Rehab & musculoskeletal | CLM | Outpatient management |
| 37 | `proc_consult_count` | int64 | **Supporting** | 0, 1 | 0 | Specialist consultations | Referral steering | CLM, NET | Gatekeeper efficiency |
| 38 | `proc_lab_count` | int64 | **Supporting** | 1, 1 | 0 | Diagnostic lab tests | Investigation intensity | CLM | Correlates with chronic burden |

---

## 8. Policy & Product Design (9 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 39 | `plan_type` | str | **Core** | PPO, HMO, EPO, POS | 0 | Network structure | Gatekeeping vs open access | PROD, ACT, NET | HMO=Gatekeeper, PPO=Open |
| 40 | `network_tier` | str | **Core** | Bronze, Silver, Gold, Platinum | 0 | Benefit richness | Actuarial value, selection | PROD, ACT | Tests adverse selection |
| 41 | `deductible` | int64 | **Supporting** | 500, 1000, 2000, 5000 | 0 | Annual deductible | Cost-sharing, moral hazard | ACT, PROD | 4 distinct levels |
| 42 | `copay` | int64 | **Supporting** | 10, 20, 30, 50 | 0 | Per-visit copay | Outpatient visit steering | ACT, PROD | 4 distinct levels |
| 43 | `policy_term_years` | int64 | **Supporting** | 1–10 | 0 | Policy tenure in years | Persistency, waiting periods | PROD, ACT | Year 1 spike vs retention |
| 44 | `policy_changes_last_2yrs` | int64 | **Supporting** | 0, 1, 2+ | 0 | Endorsements count | Churn, upgrade anti-selection | PROD, UW | Upgrades before claims |
| 45 | `provider_quality` | float64 | **Core** | 1.5–5.0 (mean 3.6) | 0 | Hospital quality rating | Value-based network tiering | NET, CM | Quality vs ALOS/Cost |
| 46 | `risk_score` | float64 | **Leakage/Audit** | 0.0–1.0 (mean 0.52) | 0 | Composite rule score | Triage benchmark only | UW, ACT | Deterministic with `is_high_risk` |

---

## 9. Financial & Outcome Fields (7 columns)

| # | Column | dtype | Role | Example | Miss% | What it means | Insurance meaning | Who uses it | Notes |
|---|--------|-------|:---:|---------|-------|---------------|-------------------|-------------|-------|
| 47 | `annual_medical_cost` | float64 | **Core Target** | 3,009 (mean), 2,083 (med) | 0 | Total medical spend | Incurred claims / primary target | ACT, FIN | Central outcome for modeling |
| 48 | `annual_premium` | float64 | **Supporting** | 582 (mean), 464 (med) | 0 | Annual premium charged | Affordability ratio numerator | ACT, PROD | Generated ($r=0.965$) |
| 49 | `monthly_premium` | float64 | **Leakage/Derived** | 48.50 | 0 | `annual_premium / 12` | Billing increment | FIN, PROD | Deterministic identity |
| 50 | `claims_count` | int64 | **Supporting** | 1.6 (mean), 0–23 | 0 | Annual claims count | Claim frequency component | ACT, CLM | 37.7% cost>0 with 0 claims |
| 51 | `avg_claim_amount` | float64 | **Supporting** | 4,672 | 0 | Paid amount per claim | Claim severity component | ACT, CLM | `total_claims_paid / claims_count` |
| 52 | `total_claims_paid` | float64 | **Leakage/Derived** | 4,672 | 0 | Sum paid claims | Loss ratio numerator | ACT, FIN | `claims_count * avg_claim_amount` |
| 53 | `is_high_risk` | int64 | **Core Target** | 0:63.2k / 1:36.8% | 0 | High-risk member flag | Care-management triage target | CM, UW | Primary classification target |
| 54 | `had_major_procedure` | int64 | **Supporting** | 0:83k / 1:17k | 0 | Major surgery/procedure | High-severity event flag | CLM, RE | Reinsurance indicator |

---

## 10. Formalized Derived Metrics for EDA

| Metric Name | Formula / Definition | Purpose | Chapter Used |
|:---|:---|:---|:---:|
| `age_group_8` | `[0–5, 6–17, 18–29, 30–39, 40–49, 50–59, 60+]` | Standardized life-stage segmentation | Ch. A, B, D |
| `income_quartile` | Income quartile buckets (Q1–Q4) | SES & Affordability distribution | Ch. A |
| `premium_to_income` | `(annual_premium / income) * 100` | Measure of household premium burden | Ch. A |
| `visit_band` | `[0, 1–2, 3–5, 6+]` | Outpatient utilization intensity | Ch. C |
| `hosp_band` | `[0, 1, 2+]` | Inpatient admission frequency | Ch. C |
| `los_per_admission`| `days_hospitalized_last_3yrs / hospitalizations_last_3yrs` | Average length of stay (ALOS) efficiency | Ch. C, D |

---

## 11. Notebook Alignment

* **Baseline Reference:** [`notebooks/04_eda_and_insurance_kpis.ipynb`](file:///c:/Gichogu/Programming/Data-Science-Interview-Project/notebooks/04_eda_and_insurance_kpis.ipynb) — Actuarial statistical distributions & diagnostic tail profiling.
* **Executive Decision Analysis:** [`notebooks/04_eda_business_decisions.ipynb`](file:///c:/Gichogu/Programming/Data-Science-Interview-Project/notebooks/04_eda_business_decisions.ipynb) — 5 Decision Chapters (A → E) anchored on corporate scheme strategy, adverse selection, and care management ROI.
