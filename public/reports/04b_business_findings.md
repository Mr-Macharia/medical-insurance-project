# 04B — Business Findings & Decisions

> **Format:** One question, one piece of evidence, one answer  
> **Technical:** [04 — Exploration](04_exploration.md)  
> **Caveat:** The dataset is synthetic. These are demonstrations of method, not advice about a real portfolio

---


## How to read this page

Each section states a question a business would actually ask, the evidence, and a one-line answer
addressed to the function that would act on it. Where the data cannot answer, that is the answer.

---

# §A — Who is in this book?

|  | value |
|:---|---:|
| count | 96639.0 |
| mean | 48.7 |
| std | 14.8 |
| min | 9.0 |
| 25% | 38.0 |
| 50% | 48.0 |
| 75% | 59.0 |
| max | 100.0 |
| 16-29 (Youth) | 10.0 |
| 30-39 (Mid-30s) | 18.4 |
| 40-49 (40s) | 24.9 |
| 50-59 (50s) | 23.1 |
| 60-69 (60s) | 14.8 |
| 70+ (Seniors 70+) | 8.8 |

![Share of members by region](assets/v2_05_region_exposure.png)

|  | members | median_cost | mean_conditions |
|:---|---:|---:|---:|
| Region |  |  |  |
| Central | 11686 | 2085.04 | 0.74 |
| East | 19366 | 2080.74 | 0.73 |
| North | 21254 | 2094.58 | 0.72 |
| South | 27040 | 2120.61 | 0.73 |
| West | 17293 | 2116.56 | 0.73 |

> **Answer:** region tells you **where to sell, not what to charge**. Median cost varies by about
> 2% across all five regions and mean chronic conditions differ in the second decimal place. A
> regional pricing or underwriting strategy has nothing to stand on here. **NET / ACT**

---

# §B — Why do unemployed members buy cover?

|  | Members | Share (%) |
|:---|---:|---:|
| Employment Status |  |  |
| Employed | 48791 | 50.5 |
| Retired | 23803 | 24.6 |
| Unemployed | 12521 | 13.0 |
| Self-employed | 11524 | 11.9 |

> **Answer:** unanswerable from this data. The unemployed cohort sits within a few percent of the
> book average on every recorded dimension — age, income, morbidity, cost, utilisation. Answering
> it needs acquisition data: channel, prior cover, purchase trigger. Better said plainly than
> dressed up as a 2% difference that is almost certainly noise.

---

# §C — Which condition should care management target?

|  | condition | members | prevalence % | extra cost per member | % of all spend |
|---:|:---|---:|---:|---:|---:|
| 0 | Liver | 1439 | 1.5 | 1039 | 2.1 |
| 1 | COPD | 3480 | 3.6 | 955 | 4.9 |
| 2 | Arthritis | 10517 | 10.9 | 906 | 14.6 |
| 3 | Hypertension | 19742 | 20.4 | 903 | 26.8 |
| 4 | Diabetes | 8341 | 8.6 | 897 | 11.7 |
| 5 | Mental health | 12658 | 13.1 | 877 | 17.5 |
| 6 | Asthma | 5708 | 5.9 | 826 | 7.9 |
| 7 | Cardiovascular | 4988 | 5.2 | 826 | 6.9 |
| 8 | Cancer | 2095 | 2.2 | 804 | 3.0 |
| 9 | Kidney | 1416 | 1.5 | 761 | 2.0 |

![Severity against portfolio burden](assets/v2_13_severity_vs_burden.png)

Severity barely varies across the ten conditions. Burden varies enormously, and it varies with
prevalence rather than with cost per member.

> **Answer:** prioritise by **prevalence x cost, not severity**. Liver disease is the worst
> condition to have and cannot move the financial needle; hypertension costs slightly less per
> member and is the largest cost pool in the book. **CM / ACT**

---

# §D — The undiagnosed diabetics

|  | Members | Share of book (%) | Share of spend (%) |
|:---|---:|---:|---:|
| Diabetes Clinical Quadrant |  |  |  |
| 1. Non-Diabetic / Normal | 88025 | 91.09 | 87.97 |
| 2. UNDIAGNOSED DIABETIC (Silent Risk) | 273 | 0.28 | 0.29 |
| 3. Controlled Diagnosed Diabetic | 1128 | 1.17 | 1.58 |
| 4. Uncontrolled Diagnosed Diabetic | 7213 | 7.46 | 10.16 |

> **Answer:** a clinical-governance win, sized honestly. These members are diabetic on the evidence
> of their own lab result with no diagnosis recorded, and identifying them is a database query
> rather than a screening programme — but they are a fraction of a percent of spend. Escalate it as
> quality of care, not as a saving. **CM**

---

# §E — Does the product ladder deliver anything?

|  | members | median_premium | provider_quality | tenure_years | policy_changes | visits | member pays % | share of book % |
|:---|---:|---:|---:|---:|---:|---:|---:|---:|
| Network Tier |  |  |  |  |  |  |  |  |
| Bronze | 28913 | 414.52 | 3.6 | 6.0 | 0.05 | 1.92 | 16.60 | 29.92 |
| Silver | 38841 | 464.77 | 3.6 | 6.0 | 0.05 | 1.95 | 18.98 | 40.19 |
| Gold | 19199 | 515.91 | 3.6 | 6.0 | 0.05 | 1.92 | 21.41 | 19.87 |
| Platinum | 9686 | 573.10 | 3.6 | 5.0 | 0.05 | 1.93 | 24.43 | 10.02 |

![Tier ladder, indexed to Bronze](assets/v2_15_tier_ladder.png)

One line moves. Provider quality is identical across all four tiers, care consumed is flat, and
median tenure on Platinum is *shorter* than on the other three.

> **Answer:** on every observable dimension the ladder is a cost-share dial, not a benefit ladder.
> **Either attach a measurable benefit to the upper tiers or collapse them.** If the benefit is
> something unrecorded — faster pre-authorisation, a wider hospital list — start recording it,
> because it cannot currently be evidenced. **PROD**

---

# §F — Does geography change consumption?

![Utilisation by settlement type](assets/v2_16_consumption_by_settlement.png)

> **Answer:** no. Every measure with enough volume to be reliable is flat to well under 1% across
> urban, suburban and rural members. The two measures that stray furthest both average under 0.4
> events per member, where a few hundredths looks dramatic as a percentage and is trivial in
> absolute terms. Network strategy cannot be built from this data. **NET**

---

# §G — Who should be enrolled first?

|  | cohort | members | % of book | % of spend | % in top decile |
|---:|:---|---:|---:|---:|---:|
| 0 | Hypertensive | 19742 | 20.4 | 26.8 | 16.6 |
| 1 | 2+ chronic conditions | 15498 | 16.0 | 24.9 | 22.0 |
| 2 | Had a major procedure | 16433 | 17.0 | 22.7 | 17.5 |
| 3 | 4+ visits last year | 14731 | 15.2 | 21.0 | 18.1 |
| 4 | Mental health condition | 12658 | 13.1 | 17.5 | 16.9 |
| 5 | Current smoker | 11677 | 12.1 | 17.3 | 19.5 |
| 6 | Hospitalised in last 3 years | 8666 | 9.0 | 14.9 | 25.0 |
| 7 | Aged 70+ | 8491 | 8.8 | 11.2 | 15.9 |
| 8 | Undiagnosed diabetic | 273 | 0.3 | 0.3 | 11.0 |

![Reach against return by cohort](assets/v2_17_care_management_targeting.png)

Two distinct plays emerge. Hypertension is the volume play — the largest pool available. Prior
hospitalisation is the precision play — a much smaller cohort, but its members land in the
expensive decile at two and a half times the base rate.

> **Answer:** build the programme on **prior hospitalisation and multi-morbidity** as the entry
> trigger, and run a **separate broad hypertension initiative**. They are different interventions
> serving different goals. **CM**

---

# §H — Can members afford this?

|  | members | median_income | median_premium |
|:---|---:|---:|---:|
| Income Band |  |  |  |
| Q1 lowest | 19412 | 13000.0 | 467.0 |
| Q2 | 19302 | 23800.0 | 468.0 |
| Q3 | 19297 | 36300.0 | 465.0 |
| Q4 | 19345 | 55200.0 | 464.0 |
| Q5 highest | 19283 | 101200.0 | 466.0 |

![Premium as a share of income](assets/v2_06_affordability_burden.png)

Median income rises nearly eightfold across the quintiles. Median premium is flat.

> **Answer:** the contribution structure is **structurally regressive**, and the mechanism is the
> pricing formula — premium keys off realised cost and tier, and income never enters it. Whether
> that is acceptable is policy rather than analysis, but it should be a deliberate choice.
> **PROD / FIN**

---

# §I — Which age group needs cover most?

|  | members | income | typical_year | bad_year | catastrophic_year | catastrophe gap | catastrophe as % of median income |
|:---|---:|---:|---:|---:|---:|---:|---:|
| Age Band |  |  |  |  |  |  |  |
| 16-29 | 9685 | 35900.0 | 1688.0 | 5061.0 | 12215.0 | 10528.0 | 29.0 |
| 30-39 | 17826 | 36400.0 | 1831.0 | 5509.0 | 13558.0 | 11727.0 | 32.0 |
| 40-49 | 24025 | 36000.0 | 2012.0 | 6024.0 | 14478.0 | 12466.0 | 35.0 |
| 50-59 | 22276 | 36400.0 | 2242.0 | 6567.0 | 15960.0 | 13719.0 | 38.0 |
| 60-69 | 14325 | 36400.0 | 2398.0 | 6875.0 | 16604.0 | 14205.0 | 39.0 |
| 70+ | 8491 | 36400.0 | 2725.0 | 7950.0 | 19916.0 | 17191.0 | 47.0 |

![Typical, bad and catastrophic years by age](assets/v2_14_bad_year_by_age.png)

Median cost rises gently with age — the argument most people reach for, and the weak one. The gap
between a typical year and a catastrophic one is what insurance actually absorbs, and it is large
at **every** age.

![Exposure gap by age and clinical burden](assets/v2_18_package_fit_by_segment.png)

> **Answer:** market to the young on **volatility, not expected cost**. Their expected cost
> genuinely is low, so that argument loses. The honest one is that a bad year is unaffordable
> relative to income at every age, including the youngest. **PROD**

---

# §J — What this dataset cannot answer

| Question | Why not |
|:---|:---|
| Is the book priced adequately? | Premium is computed from realised cost; the relationship is definitional |
| Which regions carry more risk? | Regional cost, morbidity and utilisation are flat |
| Why do unemployed members buy cover? | That cohort matches the book average on every recorded field |
| What drives plan choice? | Nothing about a member predicts their product |
| Do lifestyle factors drive morbidity? | Smokers and never-smokers show near-identical disease rates |
| Does multi-morbidity compound? | Conditions co-occur at a lift of 1.00 |
| Anything about paediatric cover | Cleaning left 35 members under 18 |

> **Governance note.** The first six of these are properties of a synthetic generator, not
> shortcomings of the analysis. A real book would answer several of them.
