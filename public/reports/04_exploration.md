# 04 — Exploration

> **Input:** `data/processed/medical_insurance_clean.csv` — 96,639 rows  
> **Principle:** Establish what the data can support, then and only then tell the business story  
> **Decisions:** [04B — Business findings](04b_business_findings.md)

---


## 1. Premium is arithmetic, not underwriting

`annual_premium` correlates with `annual_medical_cost` at **0.965**. The
strongest clinical field, chronic condition count, reaches 0.30.

That ordering is backwards: health should predict cost, and premium should be a risk judgement made
in advance.

![Premium against cost, by tier](assets/v2_01_premium_vs_cost.png)

Risk-priced premiums would produce a cloud — two members with the same eventual cost assessed
differently. Instead there are four straight lines, one per network tier, with no scatter around
them. Nothing about the member moves them off their tier's line.

Fitting the implied formula:

```
annual_premium = 200 + 0.01 x deductible + tier_rate x annual_medical_cost
tier_rate:  Bronze 0.096 · Silver 0.120 · Gold 0.144 · Platinum 0.174
```

| Test | Result |
|:---|---:|
| Share of premiums reproduced to the cent | 99.997% |
| Largest error anywhere in the book | 0.005 |
| R-squared of the formula against actual premium | 1.000000 |

![Formula residuals](assets/v2_02_premium_formula_error.png)

The largest miss anywhere is exactly the largest error that rounding to the nearest cent can
produce. This is not an approximation of how premiums were set — it is the calculation.

> **Implication.** Premium is a member contribution computed after the cost is known, and no member
> attribute enters it. Pricing adequacy cannot be assessed, loss-ratio analysis is circular, and
> every premium-derived field is barred from modelling. **ACT / FIN**

## 2. What actually moves cost

Most candidate drivers are categorical, so correlation does not apply. Effect size is measured as
eta squared — the share of cost variance falling between groups rather than within them — reported
alongside omega squared, which corrects the upward bias eta squared carries for many-level factors.

|  | eta squared % | omega squared % |
|:---|---:|---:|
| Chronic Conditions Count | 8.760 | 8.754 |
| Smoker Status | 2.612 | 2.610 |
| Had Major Procedure | 2.157 | 2.156 |
| Age Cohort (10y) | 1.548 | 1.542 |
| Glycemic Status | 0.957 | 0.956 |
| Employment Status | 0.092 | 0.089 |
| Household Size | 0.013 | 0.004 |
| Education (Qualification) | 0.010 | 0.005 |
| Region | 0.008 | 0.004 |
| Alcohol Frequency | 0.002 | 0.000 |
| Sex | 0.001 | 0.000 |
| Urban / Rural | 0.001 | 0.000 |
| Marital Status | 0.001 | 0.000 |
| Plan Type | 0.001 | 0.000 |
| Network Tier | 0.001 | 0.000 |
| Income Band | 0.000 | 0.000 |

![Share of cost variance explained](assets/v2_03_cost_drivers.png)

Four factors clear 1%. Everything a business would instinctively segment on falls below 0.1%.

A joint model confirms the verdict is not an artefact of testing one variable at a time:

| Model | R-squared on log cost |
|:---|---:|
| Four clinical and utilisation drivers | 0.194 |
| The same four plus every demographic field | 0.194 |
| **What the demographics add** | **-0.000** |

> **Carry this forward:** roughly 19% of log-cost variance is the honest ceiling for any model on
> this book. [06 — Modelling](06_modelling.md) is judged against it. **ACT**

## 3. Most fields tell you nothing about each other

Every pair of the 40-odd usable fields was tested — 1,326 pairs —
using Cramér's V, the correlation ratio or correlation, according to the pair of types.

| Strength band | Pairs |
|:---|---:|
| under 0.05 (none) | 988 |
| 0.05-0.10 (trivial) | 136 |
| 0.10-0.15 (weak) | 81 |
| 0.15-0.30 (modest) | 74 |
| over 0.30 (strong) | 47 |

988 of 1,326 pairs — three quarters of everything tested — come in under
0.05.

The strong pairs are almost all one thing measured twice:

|  | A | B | stat | value |
|---:|:---|:---|:---|---:|
| 0 | Annual Medical Cost | Annual Premium | |r| | 0.965354 |
| 1 | Hospitalizations in Last 3 Years | Days Hospitalized in Last 3 Years | eta | 0.886507 |
| 2 | Surgical Procedures Count | Had Major Procedure | Cramers V | 0.837201 |
| 3 | Risk Score | Is High Risk | eta | 0.826287 |
| 4 | HbA1c Level | Diabetes | eta | 0.791157 |
| 5 | Household Size | Dependents | Cramers V | 0.761002 |
| 6 | Visits in Last Year | Claims Count | |r| | 0.740306 |
| 7 | Annual Medical Cost | Total Claims Paid | |r| | 0.738968 |
| 8 | Average Claim Amount | Total Claims Paid | |r| | 0.736425 |
| 9 | Annual Premium | Total Claims Paid | |r| | 0.713544 |
| 10 | Age | Risk Score | |r| | 0.708295 |
| 11 | Risk Score | Chronic Conditions Count | eta | 0.682915 |

Classifying every pair above the weak threshold:

| Kind | Pairs |
|:---|---:|
| Financial, computed from each other | 15 |
| Definitional, a field against its own parts | 18 |
| Clinical or utilisation driving cost | 105 |
| **Structural, a genuine relationship** | **64** |

![Every field against every other field](assets/v2_04_association_matrix.png)

The picture is pale almost everywhere. The **Product** row and column are blank: nothing about a
member relates to which plan type, tier, deductible or copay they hold.

> **Answer:** 64 of 1,326 pairs describe a genuine
> connection between separately measured things, and all of them are clinical, utilisation or
> family composition. **UW**

## 4. Demography does not stratify health

![Ten conditions against every demographic cut](assets/v2_07_morbidity_grid.png)

Each row is a condition, each column a group, and the colour is distance from that condition's
book-wide rate. Only the age panel shows a gradient. Every other panel is pale.

![Condition prevalence by age cohort](assets/v2_08_age_morbidity_gradient.png)

Six of the ten conditions rise with age; four are flat. The steepest is hypertension, and even
there the climb is about half again from the youngest cohort to the oldest — a real shift, but one
that leaves most older members without the condition. Age tells you which way to lean, not what an
individual member carries.

### Conditions do not cluster

|  | Hypertension | Diabetes | Asthma | COPD | Cardiovascular | Cancer | Kidney | Liver | Arthritis | Mental health |
|:---|:---|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| Hypertension | NaN | 1.00 | 1.04 | 1.03 | 0.98 | 1.08 | 0.97 | 1.14 | 1.06 | 1.02 |
| Diabetes | 1.00 | NaN | 1.06 | 1.03 | 1.03 | 0.99 | 1.15 | 1.04 | 1.06 | 1.02 |
| Asthma | 1.04 | 1.06 | NaN | 1.00 | 0.98 | 1.03 | 1.16 | 1.19 | 1.04 | 1.01 |
| COPD | 1.03 | 1.03 | 1.00 | NaN | 1.04 | 0.82 | 0.96 | 0.89 | 1.08 | 1.00 |
| Cardiovascular | 0.98 | 1.03 | 0.98 | 1.04 | NaN | 0.95 | 0.88 | 0.79 | 0.96 | 0.98 |
| Cancer | 1.08 | 0.99 | 1.03 | 0.82 | 0.95 | NaN | 1.37 | 1.06 | 1.01 | 0.95 |
| Kidney | 0.97 | 1.15 | 1.16 | 0.96 | 0.88 | 1.37 | NaN | 1.09 | 0.88 | 0.98 |
| Liver | 1.14 | 1.04 | 1.19 | 0.89 | 0.79 | 1.06 | 1.09 | NaN | 1.19 | 1.23 |
| Arthritis | 1.06 | 1.06 | 1.04 | 1.08 | 0.96 | 1.01 | 0.88 | 1.19 | NaN | 1.01 |
| Mental health | 1.02 | 1.02 | 1.01 | 1.00 | 0.98 | 0.95 | 0.98 | 1.23 | 1.01 | NaN |

Every off-diagonal value sits at almost exactly 1.00. Having diabetes does not raise the chance of
kidney disease; having COPD does not raise the chance of cardiovascular disease.

> **This is the second direct evidence of synthesis.** In any real population these conditions
> co-occur. A lift of 1.00 across all 45 pairs is what independent sampling produces, and it means
> multi-morbid members cost more by addition rather than by compounding. **ACT / CM**

## 5. Where the money goes

| Statistic | Annual medical cost |
|:---|---:|
| Median | 2,103 |
| Mean | 3,033 |
| Maximum | 65,725 |

The mean sits well above the median, which happens one way: a small group costs far more than
everyone else, lifting the total without moving the member in the middle.

![Cost distribution, log scale](assets/v2_09_cost_distribution.png)

On a multiplying axis the distribution is roughly symmetric, so the spread is orderly. The
expensive members are not outliers to remove — they continue the same pattern.

![Lorenz curve of medical spend](assets/v2_10_cost_concentration.png)

The most expensive decile carries **33.5% of everything the book pays out**.

> **Implication.** A care-management programme reaching a tenth of members addresses a third of the
> cost. That concentration is what makes targeted intervention fundable at all. **CM / FIN**

![Claim frequency against claim size](assets/v2_11_frequency_vs_severity.png)

Frequency and severity move in opposite directions: members who claim often claim small. Cost here
is driven by frequency rather than by catastrophic single events.

![Cost against six utilisation measures](assets/v2_12_utilisation_dose_response.png)

All six measures climb without reversals. These are the fields worth modelling — and, unlike the
demographics, the prior-history ones are knowable before the year starts.

## 6. Field trust

`risk_score` can be rebuilt from clinical attributes alone, so it is an underwriting input rather
than a field containing the answer. But that also makes it nearly redundant:

| Feature set | R-squared on log cost |
|:---|---:|
| Observable clinical fields only | 0.164 |
| Plus `risk_score` | 0.190 |
| Plus the claims fields | 0.435 |

No new information about any member arrives between those rows. The claims fields are computed
from the cost being predicted.

> **Caveat stated plainly:** leakage is dangerous because it does not look like a bug, it looks
> like a better model. The feature contract in [06 — Modelling](06_modelling.md) enforces the
> exclusion in code rather than by memory.
