# 04 — Exploratory Data Analysis & Business Findings

> **Britam Health Insurance Project | EDA Stage**
> **Source File:** `data/processed/medical_insurance_clean.csv` (96,639 rows × 64 columns)
> **Companion Notebook:** [`notebooks/04_eda_v2.ipynb`](notebooks/04_eda_v2.ipynb)
> **Decision brief:** [`04_eda_business.md`](04_eda_business.md) — business questions, findings and decisions
> **Upstream:** [`02_data_observation.md`](02_data_observation.md) → `03_cleaning_v2.ipynb`
> **Core Principle:** *Establish what the data can support, then and only then tell the business story.*
> **Target Stakeholders:** Underwriting (UW), Actuarial Pricing (ACT), Claims Operations (CLM), Care Management (CM), Finance & Reinsurance (FIN/RE)

---

## 0. Executive summary

Four findings, in the order a decision-maker needs them.

```mermaid
flowchart LR
    A["<b>1. Pricing is arithmetic</b><br/>Premium recovered exactly<br/>from realised cost"] --> B["<b>2. Demography is inert</b><br/>Region, employment, income<br/>&lt;1% of cost variance"]
    B --> C["<b>3. Clinical burden rules</b><br/>Age + chronic count + utilisation<br/>are the only real drivers"]
    C --> D["<b>4. Money is concentrated</b><br/>Top 10% of members<br/>= 33.5% of spend"]
```

| # | Finding | Evidence | Business consequence |
|:--|:---|:---|:---|
| 1 | **`Annual Premium` is not underwritten — it is computed from the member's own realised medical cost.** | `200 + 0.01 × Deductible + tier_rate × Annual Medical Cost` reproduces **99.997%** of all 96,639 premiums to the cent (max error 0.005 — pure rounding). | No pricing-adequacy, loss-ratio or profitability conclusion can be drawn from this book. **ACT / FIN** |
| 2 | **Demographic segmentation is inert.** | Region, urban/rural, sex, education, marital status, household size, income and employment each explain **under 1%** of cost variance; all ten conditions sit within ~1pp of baseline across every one of those cuts. | Do not build regional, employment or household-based strategy on this data. **UW** |
| 3 | **Clinical burden and utilisation are the only real drivers.** | Chronic-condition count explains 8.8% of cost variance; prior hospitalisation carries a 3.00× lift into the top cost decile. | Underwrite on age, chronic count and prior utilisation. **UW / ACT** |
| 4 | **A tenth of members carry a third of the cost.** | Top decile = 33.5% of spend; top two deciles = 50.5%. Gini 0.45. | Care management targeted at 10% of the book addresses a third of the spend. **CM / CLM** |

> **One actionable clinical target:** members with **HbA1c ≥ 6.5% and no diabetes flag on file** —
> clinically diabetic, administratively invisible. See §4.4. **Sized honestly: 273 members (0.28%),
> 0.3% of spend** — a cheap clinical-governance win, not a financial one.

---

## 1. Grain, provenance & method

* **Grain:** 1 row = 1 member = 1 member-year of exposure. `Id` asserted unique in-notebook.
* **Provenance:** raw extract 100,000 rows → **96,639 retained** (3,361 deleted, 3.4%). A further **4,604 senior records were recoded, not deleted** — see §1.1.
* **Suppression rule:** any segment with **n < 100** is dropped or annotated, never plotted. This removes the 11 retained minors (0–15) and household sizes 7+ from all cross-tabs.
* **Imputation carried forward:** `Alcohol Frequency` was 30.1% missing in raw and imputed to `Non Alcoholic`. Every alcohol figure is paired with the `Alcohol_Missing` flag.

### 1.1 Cleaning decisions, and why they were made

Row loss is not neutral, so the reasoning is stated rather than implied.

| Rule | Records | Basis |
|:---|---:|:---|
| `Age == 0` with adult attributes | 165 deleted | Genuine data error |
| Preteens (1–7) with adult attributes | 472 deleted | Impossible combinations |
| Teenagers (8–15) with adult attributes | 1,632 deleted | Impossible combinations |
| Pre-adults (16–17) with adult attributes | 740 deleted | Impossible combinations |
| Ages 18–21 holding Masters/Doctorates | 352 deleted | Implausible at scale |
| **Ages 70+ marked `Employed`** | **4,604 recoded** | Retirement age is 70 |
| `Alcohol Frequency` missing | 29,185 imputed | Set to `Non Alcoholic` |

**The deletions are a modelling decision, not a data-purity one.** In the raw extract 54% of
under-18s are recorded as married and 58% carry dependents; roughly two thousand teenagers hold
graduate degrees. Some of those rows reflect real phenomena — teenage pregnancy among them — but
they are not separable at scale, and leaving them in teaches a model relationships that do not
exist. They are removed for that reason.

**The 70+ rule is a recode, not a deletion.** Members aged 70+ carrying an active `Employed` status
contradict the retirement-age-70 cohort definition, and the source assigned employment
independently of age (54.2% `Employed` at 70+ versus 55.4% under 30). Only that one field of 54 is
implausible — cost, claims, conditions and biomarkers are all valid — so the field is corrected and
the member retained. Deleting them would have halved the senior cohort from 8,491 to 3,887 and
weakened every catastrophe-exposure finding that rests on it.

> **Carry this forward:** because the rule is applied, **`Employed` is 0% at 70+ by construction.**
> That is a cleaning decision, not a discovered relationship, and is not reported as one anywhere
> in this analysis.

**Method note — why this document is audit-first.** The premium field correlates 0.965 with medical
cost. Had the analysis opened with "loss ratio by plan tier", every chart after it would have been
circular. §2 therefore tests the relationships *before* charting them.


---

## 2. Signal audit — what this data can and cannot support

### 2.1 The pricing formula, recovered

The four network tiers appear as four perfectly straight rays through the premium-vs-cost plane.
Fitting each tier and testing a closed form gives an exact reconstruction:

```
Annual Premium = 200
               + 0.01 × Deductible
               + tier_rate × Annual Medical Cost

tier_rate:  Bronze 0.096 · Silver 0.120 · Gold 0.144 · Platinum 0.174
```

| Check | Result |
|:---|:---|
| Premiums reproduced to the cent | **99.997%** (96,636 of 96,639) |
| Maximum absolute error | **0.005** — half a cent, i.e. rounding |
| Member attributes entering the formula | **none** — no age, sex, health, claims history or income |
| `Monthly Premium` | exactly `Annual Premium / 12` |

![Premium derivation](reports/figures/v2_01_premium_vs_cost.png)

> **Implication.** The member is charged a fixed percentage of what they went on to cost.
> This is not insurance pricing; it is retrospective cost-sharing. It also means `Annual Premium`
> is a **member contribution**, not a risk premium — which is the only sane reading of the
> portfolio-level loss ratio of **5.18×**.

### 2.2 Loss ratio varies by tier, and by nothing else


Median loss ratio by tier — Bronze 5.07 · Silver 4.53 · Gold 4.09 · Platinum 3.63 — is simply
`1 / tier_rate`. Across plan type, employment, region, age cohort and income band it is flat.

### 2.3 Effect-size league table

Share of annual-cost variance explained (η²) by each candidate segmentation:

| Variable | η² | Verdict |
|:---|---:|:---|
| Chronic Conditions Count | **8.76%** | Real driver |
| Smoker Status | **2.61%** | Real driver |
| Had Major Procedure | **2.16%** | Real driver |
| Age Cohort (10y) | **1.55%** | Real driver |
| Glycemic Status | 0.96% | Borderline |
| Employment Status | 0.09% | Null |
| Household Size | 0.01% | Null |
| Education | 0.01% | Null |
| Region | 0.01% | Null |
| Urban/Rural, Sex, Income Band, Marital Status, Plan Type, Network Tier, Alcohol | ≤0.00% | Null |

![Effect size league](reports/figures/v2_03_cost_drivers.png)

### 2.4 Verdict carried into every section below

| Claim | Status | Consequence |
|:---|:---:|:---|
| Premium reflects underwritten risk | **Rejected** | Recovered as a closed-form function of realised cost. |
| Loss ratio varies by segment | **Rejected** | Varies only by tier, which defines it. |
| Region / employment / household drive cost | **Rejected** | Each under 1% of cost variance. |
| Age and clinical burden drive cost | **Supported** | These carry the analysis. |
| Utilisation drives cost | **Supported** | Clean monotone dose-response, §4.2. |

---

## 3. Portfolio & demographics — exposure, not risk

Since §2 ruled these cuts out as risk factors, this section describes **who the book is** as a
distribution question.

| Dimension | Shape |
|:---|:---|
| Age | Median 48; ages 40–69 hold 62.7% of exposure |
| Sex | Balanced male/female, so no age effect is a disguised sex effect |
| Income | Strongly right-skewed; median 36,300, max 1,061,800 |
| Household | Median size 2; 7+ holds too few members to read |
| Region | South largest (28.0%), Central smallest (12.1%) |
| Employment | 50.5% employed, 24.6% retired; **12,521 members (13.0%) are unemployed and insured** |


### 3.1 Affordability is regressive

Because premium tracks cost rather than income, contribution burden falls hardest on the poorest:

![Income and affordability](reports/figures/v2_06_affordability_burden.png)

### 3.2 Household structure


### 3.3 Regional adoption — a distribution fact, not a risk fact

Exposure share differs meaningfully across regions, but settlement mix, morbidity and median cost
are identical everywhere. Region tells you where to sell, not what to charge.

![Regional exposure](reports/figures/v2_05_region_exposure.png)

### 3.4 The unemployed cohort — asked and answered honestly

13.0% of the book is unemployed. Indexed against the book average they are within a few percent on
**every** recorded dimension: age, income, chronic burden, cost, risk score and visit frequency.

> **This dataset records no attribute that explains why an unemployed person buys cover.**
> Answering that needs acquisition data — channel, prior cover, sales date — which is not present.


---

## 4. Demographics × morbidity

All ten recorded conditions tested against every demographic cut in the book.

### 4.1 The morbidity grid

One row per condition, one panel per demographic, shared diverging scale centred on that
condition's portfolio baseline. **Only the age panel lights up.**

![Morbidity grid](reports/figures/v2_07_morbidity_grid.png)

Portfolio baseline prevalence: Hypertension 20.4% · Mental health 13.1% · Arthritis 10.9% ·
Diabetes 8.6% · Asthma 5.9% · Cardiovascular 5.2% · COPD 3.6% · Cancer 2.2% · Liver 1.5% · Kidney 1.5%.

### 4.2 The age gradient — the one real morbidity signal

| Condition | 16–29 | 70+ | Lift |
|:---|---:|---:|---:|
| Hypertension | 16.8% | 26.2% | 1.56× |
| Mental health | 11.1% | 17.3% | 1.56× |
| Arthritis | 8.7% | 14.7% | 1.69× |
| Diabetes | 7.2% | 10.8% | 1.50× |
| Cardiovascular | 4.2% | 6.6% | 1.57× |
| Asthma, COPD, Cancer, Liver, Kidney | — | — | ~flat |

![Age morbidity gradient](reports/figures/v2_08_age_morbidity_gradient.png)

> **Data-quality flag for the panel.** Asthma, COPD, cancer and liver disease being flat with age is
> clinically implausible. Combined with 4.3 below, it indicates the conditions were generated
> independently rather than simulated from a disease process.

### 4.3 Conditions do not cluster

Co-occurrence lift `P(B|A) / P(B)` sits at ~1.00 for essentially every pair — the signature of
independent draws. Real comorbidity (diabetes→kidney disease, COPD→cardiovascular) is **absent**.


### 4.4 Biomarkers and the silent-risk cohort

Systolic BP is the only biomarker that climbs materially across the life course. The
`Diabetes Clinical Quadrant` field isolates the actionable group:


> **CM action:** members in quadrant 2 (HbA1c ≥ 6.5%, no diabetes flag) are clinically diabetic with
> nothing on file. At **273 members (0.28% of the book, 0.3% of spend)** this is a cheap
> clinical-governance fix — the lab value is already held — but it is a small cohort. See
> [`04_eda_business.md`](04_eda_business.md) §G for the full care-management ranking, where
> hypertension (26.8% of spend) and prior hospitalisation (25.0% tail rate) dominate.

### 4.5 Lifestyle — and the imputation caveat

Smoking is a genuine **cost** driver (η² 2.61%, 2.17× lift into the top decile) while showing **no
morbidity** effect — a contradiction worth naming. The alcohol picture cannot be read at all: the
`Non Alcoholic` category is 30% imputed and the imputed group is statistically indistinguishable
from the reported one.


---

## 5. Cost & claims severity

### 5.1 Shape and concentration

Cost is lognormal with a long tail: median 2,103, mean 3,033, maximum 65,725.

![Cost distribution](reports/figures/v2_09_cost_distribution.png)

| Concentration measure | Value |
|:---|---:|
| Top decile share of spend | **33.5%** |
| Top two deciles | **50.5%** |
| Gini coefficient | **0.45** |

![Cost concentration](reports/figures/v2_10_cost_concentration.png)

### 5.2 Frequency vs severity, and utilisation dose-response

Members who claim often claim small — total cost is frequency-driven.

![Frequency severity](reports/figures/v2_11_frequency_vs_severity.png)

Every utilisation measure shows a clean monotone dose-response, hospital days steepest. **These are
the variables that predict spend and are observable at renewal** — the practical basis for any risk
model built on this book.

![Utilisation dose response](reports/figures/v2_12_utilisation_dose_response.png)

### 5.3 Who lands in the expensive decile

| Attribute | Top decile | Everyone else | Lift |
|:---|---:|---:|---:|
| Hospitalised in last 3 yrs | 22.4% | 7.5% | **3.00×** |
| 2+ chronic conditions | 35.2% | 13.9% | **2.53×** |
| Current smoker | 23.5% | 10.8% | **2.17×** |
| 4+ visits last year | 27.6% | 13.9% | **1.99×** |
| Had major procedure | 29.8% | 15.6% | **1.91×** |
| Age 60+ | 31.6% | 22.7% | 1.39× |
| Unemployed | 13.4% | 12.9% | **1.04×** |
| Rural | 15.2% | 14.9% | **1.02×** |


> Employment status and settlement type show a lift of essentially 1.00×. They carry **no**
> information about who becomes expensive.

---

## 6. Plan & tier behaviour

### 6.1 Product structure

Silver (40%) and Bronze (30%) hold 70% of the book; Platinum 10%. The four plan types split almost
exactly evenly — the first hint that plan type is assigned, not chosen.


### 6.2 No adverse selection, no affordability sorting

Tier mix is ~30/40/20/10 in **every** segment with a readable sample — richest and poorest income
quintiles, healthy and multi-morbid, every employment status, every household size.


> **Answering the household-size and employment questions directly:** they do not influence plan
> choice in this dataset. Tier is assigned at random.

### 6.3 The premium ladder buys no measurable quality

Platinum charges **1.81×** the Bronze rate per unit of cost (member cost-share 16.6% → 24.4%), yet
median provider-quality rating is identical at 3.6 across all four tiers.

![Value and stickiness](reports/figures/v2_15_tier_ladder.png)

---

## 7. Risk-field audit

Per the decision to treat `Risk Score`, `Is High Risk` and the claims fields as suspect until proven
otherwise:

| Field | Test | Verdict |
|:---|:---|:---|
| `Risk Score` | Reconstructable from age, chronic count, BP and clinical inputs at **R² = 0.86**; adds only +0.026 R² to a cost model over those same inputs | **Legitimate input.** Safe to use, but largely redundant. |
| `Total Claims Paid`, `Average Claim Amount` | Lift log-cost R² from 0.16 → **0.44**; bounded by cost; `avg × count = total` holds arithmetically | **Outputs, not inputs. Leakage — exclude from any predictive model.** |
| `Annual Premium`, `Monthly Premium` | Recovered exactly from cost (§2.1) | **Severe leakage — exclude.** |


---

## 8. Segment scorecard & recommendation

The only two variables that legitimately segment this book are **age** and **chronic burden**.


| Segment | n | Median cost | 90th percentile | Downside gap |
|:---|---:|---:|---:|---:|
| 16–29 · no condition | 5,096 | 1,282 | 3,627 | 2,345 |
| 30–49 · no condition | 21,299 | 1,498 | 4,232 | 2,734 |
| 50–64 · no condition | 13,056 | 1,707 | 4,705 | 2,999 |
| 65+ · no condition | 5,361 | 1,936 | 5,380 | 3,445 |
| 16–29 · 1 condition | 3,507 | 2,045 | 5,706 | 3,661 |
| 30–49 · 1 condition | 15,224 | 2,310 | 6,492 | 4,182 |
| 50–64 · 1 condition | 11,855 | 2,559 | 6,970 | 4,411 |
| 65+ · 1 condition | 5,733 | 2,781 | 7,736 | 4,955 |
| 16–29 · 2+ conditions | 1,082 | 3,069 | 8,581 | 5,512 |
| 30–49 · 2+ conditions | 5,328 | 3,225 | 8,991 | 5,766 |
| 50–64 · 2+ conditions | 5,642 | 3,481 | 9,540 | 6,059 |
| **65+ · 2+ conditions** | 3,445 | 3,828 | **10,894** | **7,066** |

![Package fit by segment](reports/figures/v2_18_package_fit_by_segment.png)

### Which package suits whom

**Downside risk, not average cost, is what cover has to absorb.** On the evidence that survived §2:

| Member profile | Guidance |
|:---|:---|
| Under 50, no chronic condition | Bad-year exposure ~4,000. A **high-deductible Bronze** plan is rational — the premium formula charges 1% of deductible, so a higher deductible is close to free. |
| Any age, 1 condition | Middle ground. Bad-year exposure ~6,500. **Silver** balances contribution against exposure. |
| 50+, 2+ conditions | Bad-year exposure 9,540 (50–64) rising to 10,894 (65+) against a median near 3,500 — the widest absolute gap in the book. **Low-deductible Gold/Platinum** is where richer cover genuinely pays. |
| Prior hospitalisation, any age | 3.06× lift into the top cost decile. Highest-value target for **care management**, irrespective of plan. |

> **Caveat stated plainly:** because premium is a fixed percentage of realised cost, no tier is
> "better value" than another in this dataset — the ladder is a cost-share dial, not a benefit
> ladder. The guidance above is about **exposure to a bad year**, which is real, not about pricing
> efficiency, which is not measurable here.

---

## 9. What this dataset cannot answer

| Question | Why it cannot be answered here |
|:---|:---|
| Is the book priced adequately? | Premium recovered exactly from realised cost. The relationship is definitional. |
| Which regions should we target? | Regional cost, morbidity and tier mix are statistically flat. |
| Why do unemployed people buy cover? | That cohort is indistinguishable from the book average on every recorded field. |
| Does household size drive plan choice? | Tier mix is ~30/40/20/10 in every household size with a readable sample. |
| Do lifestyle factors drive morbidity? | Smokers and never-smokers show near-identical prevalence; 30% of alcohol data is imputed. |
| Does multi-morbidity compound? | Conditions co-occur at lift ~1.00 — drawn independently. |

### What would be needed

* **Premium built from rating factors**, or an explicit definition of what `Annual Premium` represents.
* **A time dimension** — this is one cross-sectional snapshot; persistency, claim development and trend are unobservable.
* **Provider and geography identifiers** finer than five regions.
* **Acquisition data** — channel, prior cover, sales date — to answer why any segment buys.

---

## 10. Recommendation

1. **Underwrite on age, chronic-condition count and prior utilisation.** They are the only variables that move cost, and all three are observable at renewal.
2. **Ignore region, employment, education, household size and settlement type** for risk purposes. They are exposure descriptors in this book, not risk factors.
3. **Target care management at prior hospitalisation and multi-morbidity** — a tenth of the membership accounts for a third of the spend.
4. **Escalate the undiagnosed-diabetic cohort** (HbA1c ≥ 6.5%, no diagnosis flag) to Care Management immediately.
5. **Before any modelling, drop** `Annual Premium`, `Monthly Premium`, `Total Claims Paid` and `Average Claim Amount` as leakage. `Risk Score` may be retained but adds little over its own inputs.
