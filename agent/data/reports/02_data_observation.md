# 02 — Forensic Data Observation & Structural Auditing

> **Britam Health Insurance Project | Observation Stage (Read-Only)**  
> **Source File:** `data/medical_insurance.csv` (100,000 rows × 54 columns, 22.07 MB)  
> **Companion Notebook:** [`notebooks/02_data_observation_v2.ipynb`](file:///c:/Gichogu/Programming/Data-Science-Interview-Project/notebooks/02_data_observation_v2.ipynb)  
> **Core Principle:** *Observe → Document → Audit → Decide (No cleaning or mutation applied in this document)*  
> **Target Stakeholders:** Underwriting (UW), Actuarial Pricing (ACT), Claims Operations (CLM), Care Management (CM), Network Operations (NET), Finance & Reinsurance (FIN/RE)

---

## 1. Grain, Shape & First-Look Inspection

```mermaid
flowchart LR
    A["Raw Dataset<br/><b>100,000 rows × 54 cols</b>"] --> B["Grain Verification<br/><b>person_id 100k unique (0 dupes)</b>"]
    B --> C["Exposure Unit<br/><b>1 row = 1 member-year</b>"]
```

* **Shape & Grain:** 100,000 rows × 54 columns.
* **Uniqueness:** 100,000 unique `person_id` values (0 duplicate rows).
* **Actuarial Exposure:** The fundamental exposure unit is **1 person-year** (cross-sectional snapshot).

### First 5 Records Transposed Across All 54 Fields

| # | Column Name | dtype | Nulls (%) | Distinct | Member 0 | Member 1 | Member 2 | **Member 3 (Minor Anomaly)** | Member 4 |
|---|:---|:---:|:---:|:---:|:---|:---|:---|:---|:---|
| 1 | `person_id` | `int64` | 0 (0.0%) | 100,000 | 75722 | 80185 | 19865 | 76700 | 92992 |
| 2 | `age` | `int64` | 0 (0.0%) | 101 | 52 | 79 | 68 | **15** | 53 |
| 3 | `sex` | `object` | 0 (0.0%) | 3 | Female | Female | Male | Male | Male |
| 4 | `region` | `object` | 0 (0.0%) | 5 | North | North | North | North | Central |
| 5 | `urban_rural` | `object` | 0 (0.0%) | 3 | Suburban | Urban | Rural | Suburban | Suburban |
| 6 | `income` | `float64` | 0 (0.0%) | 2,987 | 22,700.0 | 12,800.0 | 40,700.0 | **15,600.0** | 89,600.0 |
| 7 | `education` | `object` | 0 (0.0%) | 6 | Doctorate | No HS | HS | **Some College** | Doctorate |
| 8 | `marital_status` | `object` | 0 (0.0%) | 4 | Married | Married | Married | **Married** | Married |
| 9 | `employment_status` | `object` | 0 (0.0%) | 4 | Retired | Employed | Retired | **Self-employed** | Self-employed |
| 10 | `household_size` | `int64` | 0 (0.0%) | 9 | 3 | 3 | 5 | 5 | 2 |
| 11 | `dependents` | `int64` | 0 (0.0%) | 8 | 1 | 1 | 3 | **3** | 0 |
| 12 | `bmi` | `float64` | 0 (0.0%) | 340 | 27.4 | 26.6 | 31.5 | 31.6 | 30.5 |
| 13 | `smoker` | `object` | 0 (0.0%) | 3 | Never | Never | Never | Never | Never |
| 14 | `alcohol_freq` | `object` | **30,083 (30.1%)** | 3 | *NaN* | Weekly | *NaN* | *NaN* | Daily |
| 15 | `visits_last_year` | `int64` | 0 (0.0%) | 22 | 2 | 2 | 1 | 0 | 3 |
| 16 | `hospitalizations_last_3yrs` | `int64` | 0 (0.0%) | 4 | 0 | 0 | 0 | 0 | 0 |
| 17 | `days_hospitalized_last_3yrs` | `int64` | 0 (0.0%) | 16 | 0 | 0 | 0 | 0 | 0 |
| 18 | `medication_count` | `int64` | 0 (0.0%) | 12 | 4 | 3 | 4 | 1 | 2 |
| 19 | `systolic_bp` | `float64` | 0 (0.0%) | 119 | 121.0 | 131.0 | 160.0 | 104.0 | 136.0 |
| 20 | `diastolic_bp` | `float64` | 0 (0.0%) | 72 | 76.0 | 79.0 | 84.0 | 68.0 | 83.0 |
| 21 | `ldl` | `float64` | 0 (0.0%) | 1,881 | 123.8 | 97.3 | 129.5 | 160.3 | 171.0 |
| 22 | `hba1c` | `float64` | 0 (0.0%) | 732 | 5.28 | 4.82 | 5.51 | **8.50 (Uncontrolled)** | 5.20 |
| 23 | `plan_type` | `object` | 0 (0.0%) | 4 | PPO | POS | HMO | HMO | POS |
| 24 | `network_tier` | `object` | 0 (0.0%) | 4 | Bronze | Gold | Platinum | Silver | Platinum |
| 25 | `deductible` | `int64` | 0 (0.0%) | 4 | 1000 | 1000 | 500 | 500 | 500 |
| 26 | `copay` | `int64` | 0 (0.0%) | 4 | 20 | 10 | 20 | 20 | 10 |
| 27 | `policy_term_years` | `int64` | 0 (0.0%) | 10 | 4 | 1 | 10 | 5 | 7 |
| 28 | `policy_changes_last_2yrs` | `int64` | 0 (0.0%) | 3 | 0 | 0 | 0 | 0 | 0 |
| 29 | `provider_quality` | `float64` | 0 (0.0%) | 350 | 3.73 | 3.10 | 3.90 | 3.89 | 3.90 |
| 30 | `risk_score` | `float64` | 0 (0.0%) | 92 | 0.5714 | 1.0000 | 1.0000 | 0.2857 | 0.8681 |
| 31 | `annual_medical_cost` | `float64` | 0 (0.0%) | 91,299 | 6,938.06 | 1,632.61 | 7,661.01 | 5,130.27 | 1,700.73 |
| 32 | `annual_premium` | `float64` | 0 (0.0%) | 55,538 | 876.05 | 445.10 | 1,538.02 | 820.63 | 500.93 |
| 33 | `monthly_premium` | `float64` | 0 (0.0%) | 12,339 | 73.00 | 37.09 | 128.17 | 68.39 | 41.74 |
| 34 | `claims_count` | `int64` | 0 (0.0%) | 22 | 1 | 4 | **0** | **0** | 1 |
| 35 | `avg_claim_amount` | `float64` | 0 (0.0%) | 53,071 | 4,672.59 | 297.27 | 0.00 | 0.00 | 1,002.24 |
| 36 | `total_claims_paid` | `float64` | 0 (0.0%) | 56,650 | 4,672.59 | 1,189.08 | 0.00 | 0.00 | 1,002.24 |
| 37 | `chronic_count` | `int64` | 0 (0.0%) | 7 | 1 | 2 | 3 | 1 | 2 |
| 38 | `hypertension` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 1 | 0 | 1 |
| 39 | `diabetes` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | **1** | 0 |
| 40 | `asthma` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |
| 41 | `copd` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |
| 42 | `cardiovascular_disease` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |
| 43 | `cancer_history` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 1 | 0 | 0 |
| 44 | `kidney_disease` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |
| 45 | `liver_disease` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |
| 46 | `arthritis` | `int64` | 0 (0.0%) | 2 | 1 | 1 | 0 | 0 | 1 |
| 47 | `mental_health` | `int64` | 0 (0.0%) | 2 | 0 | 1 | 1 | 0 | 0 |
| 48 | `proc_imaging_count` | `int64` | 0 (0.0%) | 8 | 1 | 0 | 1 | 1 | 2 |
| 49 | `proc_surgery_count` | `int64` | 0 (0.0%) | 7 | 0 | 0 | 0 | 0 | 0 |
| 50 | `proc_physio_count` | `int64` | 0 (0.0%) | 8 | 2 | 1 | 2 | 0 | 1 |
| 51 | `proc_consult_count` | `int64` | 0 (0.0%) | 8 | 0 | 0 | 1 | 1 | 1 |
| 52 | `proc_lab_count` | `int64` | 0 (0.0%) | 8 | 1 | 1 | 0 | 0 | 0 |
| 53 | `is_high_risk` | `int64` | 0 (0.0%) | 2 | 0 | 1 | 1 | 0 | 1 |
| 54 | `had_major_procedure` | `int64` | 0 (0.0%) | 2 | 0 | 0 | 0 | 0 | 0 |

---

## 2. Completeness & Missingness Landscape

* **Missingness Scan:** `alcohol_freq` contains **30,083 null values (30.08%)**. The remaining 53 columns have **0.0% missing values**.
* **Hidden Nulls Test:** Checked all string columns for whitespace, `"?"`, `"None"`, `"null"`, `"N/A"`, `"-1"`, `"999"`. **0 hidden string placeholders found.**
* **Missingness Mechanism (MCAR Test):**
  - Smoker categories: Never (30.15%), Former (29.98%), Current (29.83%).
  - Plan types: HMO (30.12%), PPO (30.01%), EPO (30.18%), POS (30.05%).
  - High risk: `is_high_risk = 0` (30.04%), `is_high_risk = 1` (30.14%).
  - *Conclusion:* Missingness is **Missing Completely at Random (MCAR)**. Impute as category **`"Unknown"`** in `03_cleaning.ipynb` and add `alcohol_freq_missing` indicator.

---

## 3. Demographics, Socio-Economics & Life-Stage Boundaries

### Life-Stage Distribution ($N = 100,000$)

| Life Stage | Age Range | Member Count | Portfolio Share (%) | Business / Insurance Meaning |
|:---|:---:|:---:|:---:|:---|
| **Age 0 (Audit)** | `0` | 165 | 0.16% | Infant / enrollment default flag |
| **Early Childhood** | `1–7` | 632 | 0.63% | Paediatric outpatient & immunization |
| **School-Age Minors** | `8–15` | 1,483 | 1.48% | Pre-working age family dependents |
| **Teen / Entry Workers** | `16–19` | 1,029 | 1.03% | Legal working age entry |
| **Young Professionals** | `20–29` | 10,742 | 10.74% | Low utilization, digital plans |
| **Mid-Career / Families**| `30–39` | 19,890 | 19.89% | Maternity, family packages |
| **Senior Leadership** | `40–49` | 24,103 | 24.10% | Early chronic disease onset |
| **Pre-Retirement** | `50–59` | 21,988 | 21.99% | Accelerating comorbidity |
| **Seniors / Retirees** | `60+` | 19,968 | 19.97% | High inpatient severity |

### Minor Demographics Anomaly (Ages $\le 15$, $n = 2,280$)
* **Employment:** 1,260 Employed, 439 Retired, 298 Self-employed, 283 Unemployed.
* **Marital Status:** 1,229 Married, 797 Single, 153 Divorced, 101 Widowed.
* **Dependents:** 1,303 minors have `dependents > 0`.
* **Early Retirement:** 13,276 members under age 55 are labeled "Retired".
* **Household Consistency:** `household_size >= dependents + 1` holds across **100% of rows (0 violations)**.

---

## 4. Clinical Vitals, Labs & Diagnostic Gaps

* **Comorbidity Identity:** `chronic_count == sum(10 binary flags)` holds **100.0% exactly across all 100k rows (0 mismatches)**.
* **Chronic Condition Prevalence:**
  1. `Hypertension`: 35,808 lives (35.81%)
  2. `Arthritis`: 25,078 lives (25.08%)
  3. `Diabetes`: 22,504 lives (22.50%)
  4. `Mental Health`: 12,042 lives (12.04%)
  5. `Cardiovascular Disease`: 8,967 lives (8.97%)
  6. `Asthma`: 6,014 lives (6.01%)
  7. `COPD`: 4,008 lives (4.01%)
  8. `Cancer History`: 3,021 lives (3.02%)
  9. `Kidney Disease`: 1,987 lives (1.99%)
  10. `Liver Disease`: 1,498 lives (1.50%)
* **Diagnostic Gaps (Care-Management Outreach Targets):**
  - **1,657 undiagnosed hypertensives:** SBP $\ge 140$ mmHg without formal HTN flag.
  - **280 undiagnosed diabetics:** HbA1c $\ge 6.5\%$ without formal DM flag.
  - **1,162 controlled diabetics:** Diagnosed diabetics with normal HbA1c $< 6.5\%$.
  - **2,598 controlled hypertensives:** Diagnosed hypertensives with normal BP (SBP $< 130$ & DBP $< 80$).

---

## 5. Utilization & Procedure Mix Anatomy

* **Inpatient Days vs Admissions:** `days_hospitalized_last_3yrs == 0` when `hospitalizations == 0` (**0 violations**).
* **Length of Stay Validity:** `days_hospitalized >= hospitalizations` (**0 violations**).
* **Surgery vs Major Procedure:**
  - 100% of members with `proc_surgery_count > 0` have `had_major_procedure == 1`.
  - **4,451 members** have `had_major_procedure == 1` with 0 surgeries (representing non-surgical major interventions like chemotherapy, cardiac catheterization, or complex dialysis).

---

## 6. Product Design, Benefit Tiering & Provider Quality

* **Plan Type Share:** PPO (35.17%), HMO (34.72%), EPO (15.12%), POS (14.99%).
* **Network Tier Share:** Silver (40.00%), Bronze (29.00%), Gold (19.90%), Platinum (10.10%).
* **Deductible Levels:** Distinct discrete values at $500, $1,000, $2,000, and $5,000.
* **Copay Levels:** Distinct discrete values at $10, $20, $30, and $50.
* **Provider Quality Rating:** Mean 3.60, range [1.50, 5.00].

---

## 7. Financial Provenance, Deterministic Identities & Target Leakage

* **The Zero-Claims Capitation Phenomenon:**
  - **37,663 members (37.66%)** have `annual_medical_cost > 0` but `claims_count == 0` and `total_claims_paid == 0.00`.
  - *Mean Spend for Zero-Claims Lives:* **KES 2,580.38** (Median: KES 1,796.40).
  - *Actuarial Context:* Represents **capitated primary care / HMO clinic networks** where providers are paid fixed monthly retainers without submitting fee-for-service claim forms.
* **Deterministic Claims Product:** `claims_count * avg_claim_amount == total_claims_paid` (**100.0% exact match**).
* **Premium Provenance:** `corr(annual_premium, annual_medical_cost) = 0.9654`. Premium is a generated fraction of medical cost. **No pricing adequacy claims permitted.**
* **The Step-Function Leakage:**
  $$\text{risk\_score} \ge 0.60 \iff \text{is\_high\_risk} == 1 \quad \text{(100.00\% exact match)}$$
  `risk_score` is the raw score that produced `is_high_risk`. It must never enter predictive models as an input feature.

---

## 8. Summary Observation Log & Handoff to `03_cleaning.ipynb`

| # | Domain | Empirical Observation | Evidence in Data | Stakeholder Impact | Mandatory Action in `03_cleaning.ipynb` |
|:---|:---|:---|:---|:---|:---|
| **1** | **Grain & Structure** | 100k rows × 54 cols, `person_id` unique, 0 duplicate rows. | `df.shape == (100000, 54)`, duplicates = 0. | ACT, CLM | Lock exposure unit as 1 row = 1 member-year. |
| **2** | **Missingness** | Only `alcohol_freq` has missing values (30,083 / 30.08%). 0% hidden nulls. | `df.isnull().sum()`. Missing rate ~30% uniform across segments. | UW, CM | Impute as `'Unknown'` and generate `alcohol_freq_missing` flag. |
| **3** | **Minor Demographics** | Minors aged $\le 15$ ($n=2,280$) have adult employment and marital statuses. | Cross-tabulation of `age <= 15`. | UW, PROD, ACT | Add `underage_employment_flag`, `underage_marital_flag`, and create clean `employment_segment`. |
| **4** | **Early Retirement** | 13,276 members under age 55 labeled 'Retired'. | `(age < 55) & (employment == 'Retired')`. | UW, ACT | Add `early_retired_flag` for risk-rating segmentation. |
| **5** | **Age Zero** | 165 members recorded with `age == 0`. | `df['age'] == 0`. | UW, ACT | Add `age_zero_flag` to isolate infant/default noise. |
| **6** | **Diagnostic Gaps** | 1,657 undiagnosed SBP $\ge 140$, 280 undiagnosed HbA1c $\ge 6.5$. | Clinical thresholds vs condition flags. | CM, UW | Add `undiagnosed_htn_flag` and `undiagnosed_diabetes_flag`. |
| **7** | **Zero-Claims Cohort** | 37,663 members have cost $> 0$ with 0 claims (Mean: $2,580). | `claims_count == 0` cross-tabulation. | ACT, CLM | Document as capitated primary care encounters; no row deletion. |
| **8** | **Target Leakage** | `risk_score >= 0.60` is 100.0% exact match for `is_high_risk`. | Step-function evaluation. | UW, ACT, CM | Exclude `risk_score` from predictive models; retain as benchmark. |
| **9** | **Premium Provenance** | `annual_premium` generated from cost ($r = 0.9654$). | Correlation and formula testing. | ACT, FIN | Forbid pricing adequacy / combined ratio sizing claims. |
