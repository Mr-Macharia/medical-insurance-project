# 02 — Observation

> **Input:** `data/medical_insurance.csv` (raw, unmodified)  
> **Principle:** Observe and document. No row is removed and no value is corrected on this page  
> **Output:** A list of decisions handed to [03 — Cleaning](03_cleaning.md)

---


## 1. Completeness

One field of 54 has missing data: `alcohol_freq`, blank for **30,083 members**
(30.08% of the book). Every other field is complete.

Missing data concentrated in exactly one field is not transfer damage — that would scatter gaps
across many columns. It points at the collection instrument, which §5 confirms.

## 2. Numeric ranges

|  | Mean | Median | Minimum | Maximum |
|:---|---:|---:|---:|---:|
| Id | 50000.50 | 50000.50 | 1.00 | 100000.00 |
| Age | 47.52 | 48.00 | 0.00 | 100.00 |
| Income | 49873.90 | 36200.00 | 1100.00 | 1061800.00 |
| Household Size | 2.43 | 2.00 | 1.00 | 9.00 |
| Dependents | 0.90 | 1.00 | 0.00 | 7.00 |
| BMI | 26.99 | 27.00 | 12.00 | 50.40 |
| Visits in Last Year | 1.93 | 2.00 | 0.00 | 25.00 |
| Hospitalizations in Last 3 Years | 0.09 | 0.00 | 0.00 | 3.00 |
| Days Hospitalized in Last 3 Years | 0.37 | 0.00 | 0.00 | 21.00 |
| Medication Count | 1.24 | 1.00 | 0.00 | 11.00 |
| Systolic Blood Pressure | 117.81 | 117.00 | 61.00 | 183.00 |
| Diastolic Blood Pressure | 73.60 | 73.00 | 40.00 | 114.00 |
| LDL Cholesterol | 119.98 | 120.00 | 30.00 | 248.30 |
| HbA1c Level | 5.61 | 5.44 | 3.54 | 11.94 |
| Deductible | 1226.72 | 1000.00 | 500.00 | 5000.00 |
| Copay | 19.52 | 20.00 | 10.00 | 50.00 |
| Policy Term (Years) | 5.52 | 6.00 | 1.00 | 10.00 |
| Policy Changes in Last 2 Years | 0.05 | 0.00 | 0.00 | 2.00 |
| Provider Quality Rating | 3.60 | 3.60 | 1.50 | 5.00 |
| Risk Score | 0.52 | 0.51 | 0.00 | 1.00 |
| Annual Medical Cost | 3009.45 | 2082.57 | 55.55 | 65724.90 |
| Annual Premium | 582.32 | 463.58 | 211.67 | 10962.55 |
| Monthly Premium | 48.53 | 38.63 | 17.64 | 913.55 |
| Claims Count | 1.62 | 1.00 | 0.00 | 23.00 |
| Average Claim Amount | 656.51 | 318.02 | 0.00 | 30010.53 |
| Total Claims Paid | 1377.88 | 642.55 | 0.00 | 72517.95 |
| Chronic Conditions Count | 0.72 | 1.00 | 0.00 | 6.00 |
| Hypertension | 0.20 | 0.00 | 0.00 | 1.00 |
| Diabetes | 0.09 | 0.00 | 0.00 | 1.00 |
| Asthma | 0.06 | 0.00 | 0.00 | 1.00 |
| COPD | 0.04 | 0.00 | 0.00 | 1.00 |
| Cardiovascular Disease | 0.05 | 0.00 | 0.00 | 1.00 |
| Cancer History | 0.02 | 0.00 | 0.00 | 1.00 |
| Kidney Disease | 0.01 | 0.00 | 0.00 | 1.00 |
| Liver Disease | 0.01 | 0.00 | 0.00 | 1.00 |
| Arthritis | 0.11 | 0.00 | 0.00 | 1.00 |
| Mental Health Condition | 0.13 | 0.00 | 0.00 | 1.00 |
| Imaging Procedures Count | 0.51 | 0.00 | 0.00 | 7.00 |
| Surgical Procedures Count | 0.16 | 0.00 | 0.00 | 6.00 |
| Physiotherapy Procedures Count | 0.51 | 0.00 | 0.00 | 7.00 |
| Consultation Procedures Count | 0.51 | 0.00 | 0.00 | 7.00 |
| Lab Procedures Count | 0.51 | 0.00 | 0.00 | 7.00 |
| Is High Risk | 0.37 | 0.00 | 0.00 | 1.00 |
| Had Major Procedure | 0.17 | 0.00 | 0.00 | 1.00 |

Nothing is negative. Two things stand out: `age` starts at 0, and `income` is heavily skewed —
the mean sits far above the median and the maximum runs to seven figures, as the table shows.
Where a mean and a median disagree that sharply, the mean stops describing a typical member, so
**the median is used for income throughout**.

## 3. Age 0 is a placeholder, not an infant

165 members are recorded at age 0, and there are **no members aged 1 to 4
at all**. In a population of 100,000 that gap is decisive: a real population has similar
numbers of one, two, three and four-year-olds.

What those records claim about themselves:

|  | Employment | Marital status |
|:---|:---|:---|
| Divorced | NaN | 7.0 |
| Employed | 95.0 | NaN |
| Married | NaN | 98.0 |
| Retired | 30.0 | NaN |
| Self-employed | 22.0 | NaN |
| Single | NaN | 58.0 |
| Unemployed | 18.0 | NaN |
| Widowed | NaN | 2.0 |

Members recorded as infants are marked employed, retired and married. The rest of each record
describes an adult whose age was never captured.

## 4. Employment is assigned independently of age

| Employment Status | Employed | Retired | Self-employed | Unemployed |
|:---|---:|---:|---:|---:|
| Age Cohort (10y) |  |  |  |  |
| 0-15 (Minors) | 55.3 | 19.3 | 13.1 | 12.4 |
| 16-29 (Youth) | 55.4 | 19.4 | 12.2 | 13.0 |
| 30-39 (Mid-30s) | 55.5 | 19.8 | 11.7 | 13.0 |
| 40-49 (40s) | 55.1 | 20.2 | 11.9 | 12.7 |
| 50-59 (50s) | 55.5 | 19.4 | 12.0 | 13.2 |
| 60-69 (60s) | 55.4 | 20.0 | 11.7 | 12.9 |
| 70+ (Seniors 70+) | 54.2 | 20.5 | 12.1 | 13.2 |

Each row is an age band and sums to 100. If employment were related to age the rows would differ —
the under-15s barely working, the over-70s mostly retired. **Every row is the same.**

The same artefact at the top of the range:

|  | Members | Share (%) |
|:---|---:|---:|
| Employment Status |  |  |
| Employed | 4604 | 54.22 |
| Retired | 1742 | 20.52 |
| Unemployed | 1118 | 13.17 |
| Self-employed | 1027 | 12.10 |

Among members aged 70 and over, the largest single group is recorded as **actively employed** —
more of the cohort than are recorded as retired.

> **This is the first direct evidence that the dataset is generated.** A sampler drawing
> `employment_status` from a fixed distribution, independently of `age`, produces exactly this
> table. No collection process produces 55% employment among the under-15s.

The two ends need different treatment, and the reason is the number of fields in conflict. Among
the 3,044 members under 18, **2,072 are recorded as
working**, 1,632 as married, 1,330 hold a
university degree and 1,761 carry dependents — four fields disagreeing at
once, usually in the same record. Among the seniors, only the employment field disagrees.

> **Handed to cleaning.** Remove the minors, because no single repair makes those records
> coherent. Correct the field for the seniors, because 53 of their 54 fields are sound. **UW**

## 5. The alcohol field has no non-drinker option

Missing rate by group, against a 30.08% baseline:

|  |  | missing % |
|:---|:---|---:|
| Sex | Female | 30.03 |
| Male | 30.13 |  |
| Other | 30.35 |  |
| Region | Central | 29.79 |
| East | 29.85 |  |
| North | 30.29 |  |
| South | 30.18 |  |
| West | 30.14 |  |
| Urban / Rural | Rural | 30.20 |
| Suburban | 29.52 |  |
| Urban | 30.29 |  |
| Smoker Status | Current | 29.96 |
| Former | 29.74 |  |
| Never | 30.19 |  |
| Employment Status | Employed | 30.12 |
| Retired | 30.10 |  |
| Self-employed | 29.67 |  |
| Unemployed | 30.27 |  |
| Age Cohort (10y) | 0-15 (Minors) | 30.48 |
| 16-29 (Youth) | 30.15 |  |
| 30-39 (Mid-30s) | 30.51 |  |
| 40-49 (40s) | 30.06 |  |
| 50-59 (50s) | 30.25 |  |
| 60-69 (60s) | 30.04 |  |
| 70+ (Seniors 70+) | 28.70 |  |

Every group sits within a percentage point of the baseline — including smoking status, which is
where withholding would show if members were declining to answer.

The field takes exactly three values, `Occasional`, `Weekly` and `Daily`, and **all three describe
someone who drinks**. A question offering no way to answer "I do not drink", blank for 30% of
members and evenly spread across every observable group, did not fail to record answers.

> **Answer:** the blank is the answer. Cleaning fills it as a non-drinking category and keeps a
> flag marking every imputed value, because the assumption cannot be proven from the data alone.
> **UW / ACT**

## 6. A clinical cross-check worth keeping

`diabetes` is an administrative flag; `hba1c` is a lab measurement. The diagnostic threshold is
6.5%.

| Glycemic Status | HbA1c &lt; 6.5% (Normal/Pre-DM) | HbA1c &gt;= 6.5% (Diabetic) | All |
|:---|---:|---:|---:|
| Diagnosis Status |  |  |  |
| Diagnosed Diabetic | 1162 | 7431 | 8593 |
| No Diagnosis Flag | 91127 | 280 | 91407 |
| All | 92289 | 7711 | 100000 |

|  | Members | Mean_HbA1c | Median_Cost |
|:---|---:|---:|---:|
| Diabetes Clinical Quadrant |  |  |  |
| 1. Non-Diabetic / Normal | 91127 | 5.40 | 2018.94 |
| 2. UNDIAGNOSED DIABETIC (Silent Risk) | 280 | 6.62 | 1990.88 |
| 3. Controlled Diagnosed Diabetic | 1162 | 5.88 | 2910.32 |
| 4. Uncontrolled Diagnosed Diabetic | 7431 | 8.09 | 2924.21 |

> **CM action.** The undiagnosed group is diabetic on the evidence of its own lab result with no
> flag recorded. These records are not broken and no cleaning rule touches them — this is a
> clinical follow-up gap. Sized honestly in
> [04B — Business findings](04b_business_findings.md) §D.
