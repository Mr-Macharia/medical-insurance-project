# 06 — Modelling

> **Frame:** `df_ml` — 40 renewal-legal columns plus 11 engineered features  
> **Split:** 72,479 training members, 24,160 held out  
> **Artefacts:** `updated_models/*.pkl` with metadata sidecars  
> **Ceiling:** [04 — Exploration](04_exploration.md) §2 puts the honest ceiling near 0.19 on log cost

---


## 1. The analysis frame is not the modelling frame

The exploration frame describes what already happened, so it may look at realised cost and premium.
A model cannot. Three separate problems are removed, and they are different problems.

### Leaked fields — computed from the answer

|  | why it is barred |
|:---|:---|
| Annual Premium | = 200 + 0.01 x Deductible + tier_rate x Annual... |
| Monthly Premium | = Annual Premium / 12, so equally derived |
| Total Claims Paid | the insurer's share OF the target, bounded by it |
| Average Claim Amount | Total Claims Paid divided by Claims Count |
| Loss Ratio | = cost / premium, built during the exploratory... |
| Risk Score | 86% rebuildable from clinical inputs, so it ad... |
| Is High Risk | a thresholded version of Risk Score |

### Same-period fields — real, but unknowable at renewal

|  | why it cannot be used at renewal |
|:---|:---|
| Claims Count | the frequency leg of total_claims_paid = count... |
| Visits in Last Year | this year's visits, counted after the year hap... |
| Imaging Procedures Count | this year's procedures |
| Surgical Procedures Count | this year's procedures |
| Physiotherapy Procedures Count | this year's procedures |
| Consultation Procedures Count | this year's procedures |
| Lab Procedures Count | this year's procedures |
| Had Major Procedure | derived from this year's surgical count |

These are not leakage in the strict sense. They are simply not available at the moment a prediction
is needed: a model requiring this year's visit count in order to predict this year's cost cannot be
run at renewal.

### What remains

| | Count |
|:---|---:|
| Raw renewal-legal columns | 40 |
| Engineered features added inside the pipeline | 11 |
| Numeric features | 41 |
| Categorical features | 10 |

The engineered block runs **inside** the pipeline rather than on the frame, so a saved model takes
raw member records. Every engineered feature is row-wise, computed from one member's own fields
with nothing pooled across members, so it cannot carry information from the held-out set into
training.

## 2. What leakage does to a score

| Feature set | R-squared |
|:---|---:|
| With the premium and claims fields | 0.9994 |
| Renewal-legal only | 0.2056 |

No information about any member arrives between those two runs. The first model was handed
`annual_premium` and inverted the formula from [04 — Exploration](04_exploration.md) §1.

> **Caveat stated plainly:** leakage does not look like a mistake, it looks like success. A model
> reporting 0.9994 passes a review that
> 0.2056 would struggle with, and only one of them works on
> a member whose cost is not yet known. The feature contract is asserted in code so that a field
> added back without thinking stops the notebook rather than quietly flattering the result.

## 3. Model A — expected cost

Medical cost is skewed, so a model trained on raw amounts chases the largest values. The standard
fix is to fit on a log scale and convert back — and that conversion returns the median of a group
rather than its mean, so every prediction comes back systematically light.

|  | R2 | MAE | MAE as % of median cost | mean_ratio |
|:---|---:|---:|---:|---:|
| model |  |  |  |  |
| baseline (always the mean) | -0.000 | 2000.420 | 95.144 | 1.006 |
| ridge on log cost | 0.094 | 1670.225 | 79.440 | 0.758 |
| boosted trees on log cost | 0.098 | 1661.692 | 79.034 | 0.754 |
| boosted trees, gamma loss | 0.167 | 1767.588 | 84.070 | 0.989 |

`mean_ratio` is total predicted over total actual and should sit at 1.00. The two log-scale models
under-collect on the whole book by roughly a quarter, in one direction for every member. The gamma
model, fitted directly in money, does not.

The standard correction confirms the diagnosis rather than replacing the fix:

| | |
|:---|---:|
| Correction factor | 1.317 |
| R-squared after correction | 0.1662 |
| mean_ratio after correction | 0.993 |

Two different repairs arrive at the same place.

### What the renewal-legal contract cost

|  | R2 | MAE | mean_ratio |
|:---|---:|---:|---:|
| renewal-legal (the contract) | 0.167 | 1767.588 | 0.989 |
| plus same-period fields | 0.169 | 1762.073 | 0.987 |

The same-period model scores better, and by almost nothing. The prior-history fields carry nearly
everything the same-period fields do, so a model that can actually be run at renewal costs
essentially no accuracy.

### Group accuracy, which is what a technical premium needs

|  | members | predicted | actual | error % |
|:---|---:|---:|---:|---:|
| decile |  |  |  |  |
| 0 | 2416 | 1541.5 | 1557.0 | -1.0 |
| 1 | 2416 | 1838.0 | 1866.8 | -1.5 |
| 2 | 2416 | 2050.5 | 2012.8 | 1.9 |
| 3 | 2416 | 2330.8 | 2340.1 | -0.4 |
| 4 | 2416 | 2636.3 | 2647.3 | -0.4 |
| 5 | 2416 | 2897.9 | 2895.9 | 0.1 |
| 6 | 2416 | 3137.9 | 3229.5 | -2.8 |
| 7 | 2416 | 3554.7 | 3640.0 | -2.3 |
| 8 | 2416 | 4220.6 | 4254.9 | -0.8 |
| 9 | 2416 | 5666.5 | 5761.7 | -1.7 |

![Predicted against actual, by predicted-cost decile](assets/v3_01_cost_model_by_group.png)

> **Answer:** the model cannot say what an individual will cost, but it sorts members into groups
> and prices each group correctly. That is exactly what a technical premium needs, and it is why
> both numbers are reported rather than the R-squared alone. **ACT**

### Validation

| | |
|:---|---:|
| Cross-validated R-squared, mean | 0.165 |
| Cross-validated R-squared, standard deviation | 0.004 |
| Training R-squared | 0.195 |
| Held-out R-squared | 0.167 |
| Overfit gap | 0.029 |

|  | training members | training R2 | cross-validated R2 |
|---:|---:|---:|---:|
| 0 | 16106 | 0.251 | 0.154 |
| 1 | 32213 | 0.221 | 0.162 |
| 2 | 48319 | 0.213 | 0.163 |
| 3 | 64426 | 0.195 | 0.165 |

The cross-validated score flattens well before the full dataset. **More members of the same kind
would not help** — the ceiling is information, not sample size, and
[04 — Exploration](04_exploration.md) §2 reached the same ceiling independently.

### Constraints and attribution

Cost is forced non-decreasing in age, chronic burden and prior inpatient history — a shape an
actuary can defend in a pricing committee.

| | R-squared |
|:---|---:|
| Unconstrained | 0.1666 |
| With monotonic constraints | 0.1654 |

The constraints cost almost nothing, because the shape they enforce is the shape the data already
had.

![SHAP attribution for the cost model](assets/v3_04_shap_summary.png)

## 4. Model B — who becomes expensive

High cost is defined as the top decile, which is the group carrying a third of all spend.

| | |
|:---|---:|
| Threshold cost | 6,270 |
| Share of the held-out group above it | 0.101 |

Accuracy is useless here: predicting "not high cost" for everybody would be right 90% of the time.

| Measure | Value |
|:---|---:|
| ROC-AUC | 0.7574 |
| PR-AUC | 0.2650 |
| Brier, raw model | 0.1946 |
| Prevalence | 0.1009 |

PR-AUC needs comparing against the base rate rather than against 1.0, and it lands well above it.

### The Brier score problem

| | |
|:---|---:|
| Brier, raw model | 0.1946 |
| Brier, always predicting the base rate | 0.0907 |
| Brier, calibrated | 0.0825 |

The raw model is **worse than a constant baseline**, and the cause is the class weighting that stops
it ignoring rare high-cost members: it inflates probabilities without harming the ranking.

![Calibration before and after](assets/v3_02_risk_model_calibration.png)

Calibration brings the score below the baseline. Beating the baseline is the test that matters — it
means the probabilities carry real information about individuals rather than repeating the
book-wide rate.

> **Implication.** For **ranking** members into a targeting list, either version works. For
> **quoting a probability**, only the calibrated one is defensible.

### Turning it into a decision

|  | capacity % | members enrolled | precision | recall | lift | % of spend reached |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 2.0 | 483 | 0.410 | 0.081 | 4.062 | 4.533 |
| 1 | 5.0 | 1208 | 0.363 | 0.180 | 3.593 | 10.633 |
| 2 | 10.0 | 2416 | 0.307 | 0.304 | 3.043 | 19.046 |
| 3 | 15.0 | 3624 | 0.274 | 0.408 | 2.718 | 26.516 |
| 4 | 20.0 | 4832 | 0.252 | 0.499 | 2.496 | 33.207 |
| 5 | 30.0 | 7248 | 0.214 | 0.635 | 2.118 | 45.096 |

The threshold is derived on a validation split carved from the training members, on the calibrated
scale, then evaluated once on the held-out set.

| | |
|:---|---:|
| Operating threshold | 0.2352 |
| Members enrolled in the held-out group | 2,371 |
| Precision at capacity | 0.309 |
| Recall at capacity | 0.300 |
| Lift over the base rate | 3.06 |
| Cross-validated ROC-AUC | 0.757 ± 0.004 |

![What the risk model relies on](assets/v3_03_risk_model_importance.png)

Four fields do nearly all the work, and all four are known before the year starts. Demographic
fields sit at the bottom near zero — consistent with them explaining under 1% of cost variance
each.

## 5. Fairness, measured rather than asserted

An importance table is not a fairness audit. Both models are measured directly across sex, region
and age band:

|  | dimension | group | members | cost model bias % | risk model AUC |
|---:|:---|:---|---:|---:|---:|
| 0 | Sex | Female | 11912 | -0.8 | 0.759 |
| 1 | Sex | Male | 11748 | -1.3 | 0.759 |
| 2 | Sex | Other | 500 | -2.0 | 0.757 |
| 3 | Region | Central | 2917 | 0.8 | 0.764 |
| 4 | Region | East | 4883 | 1.8 | 0.760 |
| 5 | Region | North | 5318 | -2.8 | 0.752 |
| 6 | Region | South | 6708 | -2.6 | 0.770 |
| 7 | Region | West | 4334 | -0.9 | 0.748 |
| 8 | age band | &lt;=29 | 2484 | -2.1 | 0.790 |
| 9 | age band | 30-49 | 10454 | -1.6 | 0.767 |
| 10 | age band | 50-64 | 7552 | 0.9 | 0.735 |
| 11 | age band | 65+ | 3670 | -3.2 | 0.722 |

> **Governance note.** Cost bias sits within a few points of zero and ranking quality is stable
> across sex and region. Before deployment this should be rerun on the actual enrolment list rather
> than on a random split, and the affordability finding in
> [04B](04b_business_findings.md) §H reviewed with compliance. **UW / PROD**

## 6. Cross-subsidy

Premium is not a risk premium, but a company would still ask who contributes more than their
risk-based cost.

|  |  | members | actual_contribution | expected_cost | ratio actual / expected |
|:---|:---|---:|---:|---:|---:|
| age band | chronic band |  |  |  |  |
| 16-29 | 0 conditions | 1256 | 425.0 | 1829.0 | 0.23 |
| 1 condition | 946 | 575.0 | 2773.0 | 0.21 |  |
| 2+ conditions | 276 | 708.0 | 3954.0 | 0.18 |  |
| 30-49 | 0 conditions | 5296 | 472.0 | 2088.0 | 0.23 |
| 1 condition | 3789 | 607.0 | 3140.0 | 0.19 |  |
| 2+ conditions | 1369 | 748.0 | 4293.0 | 0.17 |  |
| 50-64 | 0 conditions | 3251 | 495.0 | 2328.0 | 0.21 |
| 1 condition | 2898 | 634.0 | 3430.0 | 0.18 |  |
| 2+ conditions | 1403 | 768.0 | 4665.0 | 0.16 |  |
| 65+ | 0 conditions | 1316 | 540.0 | 2574.0 | 0.21 |
| 1 condition | 1451 | 677.0 | 3696.0 | 0.18 |  |
| 2+ conditions | 903 | 865.0 | 5002.0 | 0.17 |  |

![Actual contribution over model-expected cost](assets/v3_05_cross_subsidy.png)

The ratios are uniform, and **that uniformity is the finding**: a contribution formula that reads
realised cost cannot cross-subsidise between risk segments. Descriptive only — the premium field's
provenance still forbids an adequacy claim.

## 7. The actuarial decomposition

|  | frequency relativity | severity relativity | pure premium relativity |
|:---|---:|---:|---:|
| Age | 0.999 | 1.007 | 1.006 |
| Chronic Conditions Count | 1.793 | 1.025 | 1.839 |
| Hospitalizations in Last 3 Years | 0.974 | 1.090 | 1.061 |
| Days Hospitalized in Last 3 Years | 1.004 | 1.107 | 1.112 |
| BMI | 1.000 | 1.010 | 1.011 |
| Systolic Blood Pressure | 1.001 | 1.000 | 1.000 |
| HbA1c Level | 1.004 | 1.003 | 1.007 |
| Smoker Status_Former | 0.980 | 0.763 | 0.747 |
| Smoker Status_Never | 0.975 | 0.648 | 0.632 |

|  | actual_mean | predicted_mean | error % |
|:---|---:|---:|---:|
| decile |  |  |  |
| 0 | 1550.0 | 1217.0 | -21.5 |
| 1 | 1855.0 | 1349.0 | -27.3 |
| 2 | 1981.0 | 1472.0 | -25.7 |
| 3 | 2386.0 | 1721.0 | -27.9 |
| 4 | 2814.0 | 2223.0 | -21.0 |
| 5 | 2928.0 | 2493.0 | -14.9 |
| 6 | 3230.0 | 2762.0 | -14.5 |
| 7 | 3828.0 | 3378.0 | -11.8 |
| 8 | 4142.0 | 4619.0 | 11.5 |
| 9 | 5492.0 | 8371.0 | 52.4 |

The decomposition orders groups in the same direction as the boosted model, but its group errors
are far larger — heavily under on the cheap deciles and heavily over on the most expensive.

> **Answer:** keep the relativities for the argument they support — which factors move frequency and
> which move severity — and use Model A for any number that has to be right. **ACT**

## 8. Model card

| | Model A — expected cost | Model B — high-cost risk | Model C — bad year |
|:---|:---|:---|:---|
| **File** | `costA_renewal_gamma.pkl` | `riskB_renewal_calibrated.pkl` | `costQ_p90.pkl` |
| **Use for** | Group and segment expected cost | Care-management enrolment | Bad-year exposure planning |
| **Never for** | Pricing an individual member | Pricing, refusing cover, loading a premium | Individual pricing |
| **Key metric** | Every decile within a few percent of actual | Lift 3.06 over random | p90 coverage 89.5% |

### Round-trip check

|  | Id | actual cost | predicted cost | predicted bad year | risk of top decile | flag for care management |
|---:|---:|---:|---:|---:|---:|:---|
| 0 | 75722 | 6938.0 | 2946.0 | 5826.0 | 0.078 | False |
| 1 | 80185 | 1633.0 | 4288.0 | 8036.0 | 0.194 | False |
| 2 | 19865 | 7661.0 | 5560.0 | 10260.0 | 0.273 | True |
| 3 | 92992 | 1701.0 | 3982.0 | 7698.0 | 0.161 | False |
| 4 | 76435 | 2697.0 | 2103.0 | 4713.0 | 0.071 | False |

All three models load from disk and score raw member records with no preparation, which confirms
that bundling the engineering and encoding inside the pipeline was correct. A recipient needs the
cleaned CSV schema and nothing else.

The predictions also make the individual-level limit concrete: the misses on single members are
large, and that is what an R-squared of 0.167 looks like inspected one member at
a time.

### What limits all three

1. **No time dimension.** One snapshot, one year per member, so these relate attributes to
   same-period cost rather than forecasting the next year. Deployment needs several years of history
   and a test on a later year than the one trained on.
2. **The ceiling is genuine.** 0.165 cross-validated, and
   [04 — Exploration](04_exploration.md) §2 reached the same place by a different route. A much
   higher score means checking the feature contract first.
3. **The data is synthetic.** The independence structure that makes these models honest also caps
   what they can learn.
4. **No model may use the alcohol field.** Its largest category is entirely imputed.
