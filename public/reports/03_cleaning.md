# 03 — Cleaning

> **Input:** raw extract, 100,000 rows  
> **Output:** `data/processed/medical_insurance_clean.csv` — 96,639 rows  
> **Standard:** A record is removed only when the combination of values in it could not describe a real person  
> **Companion:** [02 — Observation](02_observation.md)

---


## 1. The standard applied

Deleting rows is not neutral: every row removed is exposure the book really carried. A record is
removed only when **no single repair makes it coherent**. A seven-year-old recorded as married with
a doctorate is a broken record; a 25-year-old with high blood pressure is unusual and stays.

There is a modelling reason as well. Left in the training set, two thousand teenagers holding
doctorates teach a model that education carries no information about age.

## 2. The decision log

|  | Step | Column | Action | Records_Affected | Rows_Deleted | Rationale | Downstream_Impact |
|---:|---:|:---|:---|---:|---:|:---|:---|
| 0 | 1 | Age | Row deletion (corrupted age 0 records) | 165 | 165 | Every age 0 record carried at least one imposs... | Working dataset: 99,835 rows, ages 1 to 100 |
| 1 | 2 | Age Groups / Age_Life_Stage | Life-stage engineering | 99835 | 0 | Segmented ages into nine actuarial cohorts and... | Enables life-stage stratified analysis, and se... |
| 2 | 3 | Age Groups (preteens) | Row deletion (corrupted preteen records) | 472 | 472 | Ages 1-7 carrying marriage, employment, retire... | Working dataset: 99,363 rows. No members under... |
| 3 | 4 | Age Groups (teenagers) | Row deletion (corrupted teenager records) | 1632 | 1632 | Ages 8-15 carrying alcohol, smoking, marriage,... | Working dataset: 97,731 rows. Eleven teenagers... |
| 4 | 5 | Age Groups (preadults) | Row deletion (corrupted preadult records) | 740 | 740 | Ages 16-17 carrying alcohol, marriage, divorce... | Working dataset: 96,991 rows |
| 5 | 6 | Employment Status (70+) | Field recode, not deletion | 4604 | 0 | Recoded Employed to Retired for members aged 7... | No rows lost. Full 70+ cohort of 8,491 retaine... |
| 6 | 7 | Alcohol Frequency | Domain-specific categorical imputation | 29185 | 0 | Filled blanks as Non Alcoholic. DISCLOSURE: th... | Alcohol Frequency is complete, but no underwri... |
| 7 | 8 | Education (Qualification) | Row deletion (implausible early graduates) | 352 | 352 | Ages 18-21 holding Masters or Doctorate. Genui... | Working dataset: 96,639 rows |
| 8 | 9 | undiagnosed_htn_flag / early_retired_flag | Feature engineering | 0 | 0 | Marked members with a systolic reading at or a... | Available to the care-management analysis in s... |

## 3. Reconciliation

| | Rows |
|:---|---:|
| Started with | 100,000 |
| Deleted | 3,361 |
| Recoded, not deleted | 4,604 |
| Expected remaining | 96,639 |
| **Actually remaining** | **96,639** |
| Missing values anywhere | 0 |
| Duplicated rows | 0 |
| Unique member ids | 96,639 |

> **Why the log separates deletions from records affected.** One rule touched
> 4,604 members without removing any of them. Counting every rule's
> affected records as deletions gives 7,965 and disagrees
> with the row count by exactly that recode. The distinction has to be structural, not a matter of
> reading the action text.

## 4. What was lost

The deletions were driven by attribute *combinations*, so similarity between the removed and the
retained has to be demonstrated rather than assumed.

|  | Deleted (n=3,361) | Retained (n=96,639) | Difference (%) |
|:---|---:|---:|---:|
| Mean annual medical cost | 2323.02 | 3033.33 | -23.4 |
| Median annual medical cost | 1559.46 | 2102.51 | -25.8 |
| Mean claims count | 1.50 | 1.63 | -8.0 |
| Mean chronic conditions | 0.62 | 0.73 | -15.1 |
| Mean risk score | 0.18 | 0.53 | -66.0 |
| High-risk rate (%) | 1.96 | 37.99 | -94.8 |
| Smoker, current or former (%) | 31.54 | 30.25 | 4.3 |
| Female (%) | 49.00 | 49.20 | -0.4 |
| Mean income | 48920.89 | 49907.05 | -2.0 |

Sex, income and smoking match within a few percent, so the deletions hit the artefact rather than a
real sub-population. The outcome columns do not match — the deleted members are markedly cheaper
and lower risk.

That gap is **age structure, not bias**. The deletions removed children and young adults, risk
score is age-driven, and cost rises with age. The one band containing both deleted and retained
members tests it directly:

|  | Deleted 18-21 (n=352) | Retained 18-21 (n=1,762) |
|:---|---:|---:|
| Mean annual medical cost | 2411.83 | 2362.37 |
| Median annual medical cost | 1524.32 | 1581.56 |
| Mean claims count | 1.45 | 1.48 |
| Mean chronic conditions | 0.61 | 0.59 |
| Mean risk score | 0.19 | 0.19 |
| High-risk rate (%) | 3.12 | 2.44 |
| Smoker, current or former (%) | 28.98 | 30.31 |
| Female (%) | 47.44 | 48.24 |
| Mean income | 47268.75 | 49937.51 |

Within a single age band the two groups are close on every outcome.

> **Carry this forward:** the cleaned book is older, sicker and more expensive than the raw
> extract. Any raw-versus-cleaned comparison must adjust for age first. **ACT**

## 5. Three constraints on everything downstream

1. **This is an adult book.** The childhood rules left 35 members under 18, so no question about
   paediatric cover can be answered from it.
2. **`Employed` is 0% among the over-70s by construction.** That is the recode rule showing up in
   the data. Any analysis reporting an age-to-employment relationship is reporting the rule back.
3. **The `Non Alcoholic` category is 100% imputed.** It was inferred from the absence of a
   response, never recorded. No underwriting, pricing or care-management decision should use it.
