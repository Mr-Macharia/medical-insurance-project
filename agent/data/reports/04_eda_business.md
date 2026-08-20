# 04B — Business Questions, Findings & Decisions

> **Britam Health Insurance Project | Decision Brief**
> **Companion notebook:** [`notebooks/04_eda_v2.ipynb`](notebooks/04_eda_v2.ipynb) — Part 2
> **Technical backing:** [`04_eda.md`](04_eda.md) — the full EDA and data audit
> **Method:** compute the result in code → print it → chart only what a table cannot show → answer in one line
> **Format:** presenting script. Each section is one question, one chart, one answer.

---

## How this document was built

Nothing here was hypothesised in advance. Section A scans **every variable against every other
variable**; the sections that follow exist because the scan and the tables pointed at them.

Where a table settles a question, the table is the deliverable. A chart appears only where the
shape, gradient or trade-off is invisible in numbers.

---

# §A — Associate everything against everything

**Question: what relationships exist in this data at all?**

Part 1 only ever asked *"does X move cost?"*. That leaves every variable-to-variable relationship
untested — a plausible business hypothesis like *"smokers are probably more likely to have
dependents"* could not have been answered, or even noticed.

So: **52 fields, 1,326 pairs**, each with the right statistic for its data types. Engineered
re-encodings (`Age Cohort`, `Glycemic Status`, `Income Band`…) are excluded — scanning `Age`
against our own age bands measures the binning, not the portfolio.

| Statistic | Used for |
|---|---|
| Cramér's V (bias-corrected) | categorical × categorical |
| Correlation ratio (η) | categorical × numeric |
| \|Pearson r\| | numeric × numeric |

### Result

| Strength band | Pairs | Share |
|---|---:|---:|
| < 0.05 — none | 988 | 74.5% |
| 0.05–0.10 — trivial | 136 | 10.3% |
| 0.10–0.15 — weak | 81 | 6.1% |
| 0.15–0.30 — modest | 74 | 5.6% |
| > 0.30 — strong | 47 | 3.5% |

After removing pairs that are circular (financial fields computed from each other) or definitional
(a field against its own components), **64 of 1,326 pairs — 4.8% — are genuine, non-circular
structure.** Every one of them is clinical, utilisation or family composition.

![Association matrix](reports/figures/v2_04_association_matrix.png)

> **Answer:** the matrix is pale almost everywhere. Association concentrates in three small blocks —
> family composition, the clinical/utilisation block, and the financial fields computed from each
> other. **The entire Product block is blank: nothing about a member predicts what they buy.**

### Tested hypotheses

Business-language hypotheses a panel would actually raise, each measured rather than assumed:

| Hypothesis | Statistic | Verdict |
|:---|---:|:---|
| Household size tracks dependents | 0.762 | **Structural** |
| Prior hospitalisation predicts cost | 0.210 | **Supported** |
| Older members hold more conditions | 0.129 | Weak |
| ~~Older members are more likely retired~~ | — | **Excluded — see note** |
| Smokers have higher BMI | 0.013 | Not supported |
| Men and women differ in morbidity | 0.008 | Not supported |
| Better-educated members are healthier | 0.005 | Not supported |
| Rural members cost less | 0.003 | Not supported |
| The chronically ill choose richer networks | 0.005 | Not supported |
| Higher earners are healthier | 0.005 | Not supported |
| Bigger households buy richer cover | 0.001 | Not supported |
| Rural members consume less care | 0.004 | Not supported |
| Higher earners buy the richer tiers | 0.003 | Not supported |
| Married members claim more | 0.003 | Not supported |
| **Smokers are more likely to have dependents** | **0.000** | **Not supported** |
| The unemployed buy cheaper cover | 0.000 | Not supported |
| Diabetics pick lower deductibles | 0.000 | Not supported |

---

# §B — How does the book hang together?

**Question: if most things are unrelated, what *is* the portfolio's structure?**

| Relationship | Statistic | Reading |
|:---|---:|:---|
| Household size ↔ Dependents | 0.762 | Family composition |
| Age ↔ Systolic BP | 0.498 | Ageing physiology |
| Chronic count ↔ utilisation (visits, meds, procedures) | 0.39–0.49 | Sicker members consume more |
| Marital status ↔ Household size | 0.317 | Family composition |
| ~~Age ↔ Employment status~~ | — | **Excluded: an artefact of our own cleaning rule, not a finding** |


> **Answer:** the portfolio's only skeleton is **family composition and ageing physiology**
> (blood pressure with age, utilisation with chronic burden). Nothing else about a member predicts
> anything else about them.
>
> **Note on employment and age.** An earlier version reported an age→retirement transition here.
> It is not a finding: the cleaning rule recodes `Employed` to `Retired` at 70+, so `Employed` is 0%
> in that band **by construction**. The pattern measures our own rule, not the portfolio, and has
> been removed from the structural list.

---

# §C — Which condition is high risk?

**Question: where should clinical attention go?**

The instinctive answer is "the condition that costs the most per member". The data says that
framing produces the wrong priority list.

| Condition | Prevalence | Extra cost per member | % of ALL portfolio spend |
|:---|---:|---:|---:|
| **Hypertension** | 20.4% | +903 | **26.8%** |
| Mental health | 13.1% | +877 | 17.5% |
| Arthritis | 10.9% | +906 | 14.6% |
| Diabetes | 8.6% | +897 | 11.7% |
| Asthma | 5.9% | +826 | 7.9% |
| Cardiovascular | 5.2% | +826 | 6.9% |
| COPD | 3.6% | +955 | 4.9% |
| Cancer | 2.2% | +804 | 3.0% |
| **Liver disease** | 1.5% | **+1,039** | 2.1% |
| Kidney disease | 1.5% | +761 | 2.0% |

**Severity spans just 1.37× across all ten conditions. Burden spans 13.5×.**

![Severity vs burden](reports/figures/v2_13_severity_vs_burden.png)

> **Answer:** liver disease is worst for the *member* (+1,039 each). Hypertension is worst for the
> *book* (26.8% of all spend) — purely because 20% of members have it. **Prioritise by prevalence ×
> cost, not by severity.**

---

# §D — Which age group needs insurance?

**Question: who should we be selling to, and on what argument?**

Average cost answers this badly. Insurance absorbs the **bad year**, so the honest measure is the
gap between a normal year and a bad one.

| Age band | Members | Median cost | Bad year (p90) | Catastrophe (p99) | Catastrophe as % of income |
|:---|---:|---:|---:|---:|---:|
| 16–29 | 9,685 | 1,688 | 5,061 | 12,215 | **29.3%** |
| 30–39 | 17,826 | 1,831 | 5,509 | 13,558 | 32.2% |
| 40–49 | 24,025 | 2,012 | 6,024 | 14,478 | 34.6% |
| 50–59 | 22,276 | 2,242 | 6,567 | 15,960 | 37.7% |
| 60–69 | 14,325 | 2,398 | 6,875 | 16,604 | 39.0% |
| 70+ | **8,491** | 2,725 | 7,950 | 19,916 | **47.2%** |

![Cost fan by age](reports/figures/v2_14_bad_year_by_age.png)

> **Answer:** everyone needs it, but for different reasons. Median cost rises only 1.61× with age —
> a weak sales argument. **A 16–29 member already faces a catastrophe year costing 29% of their
> annual income.** Sell the young on volatility protection, not on expected spend.

---

# §E — What does the tier ladder actually deliver?

**Question: is our product ladder doing anything?**

| Tier | Members | Share | Member pays (% of own spend) | Provider quality | Median tenure | Churn | Visits/yr |
|:---|---:|---:|---:|---:|---:|---:|---:|
| Bronze | 28,915 | 29.9% | **16.6%** | 3.6 | 6 | 0.052 | 1.90 |
| Silver | 38,832 | 40.2% | 19.0% | 3.6 | 6 | 0.050 | 1.93 |
| Gold | 19,251 | 19.9% | 21.4% | 3.6 | 6 | 0.051 | 1.91 |
| Platinum | 9,641 | 10.0% | **24.4%** | 3.6 | **5** | 0.050 | 1.92 |

![Tier ladder value](reports/figures/v2_15_tier_ladder.png)

> **Answer:** no. Cost-share climbs **1.47×** from Bronze to Platinum while provider quality is
> identical at 3.6, churn and visits differ by under 3%, and Platinum tenure is if anything a year
> *shorter*. **The ladder is a cost-share dial wearing the costume of a benefit ladder.**

---

# §F — Does where a member lives change what they consume?

**Question: is there a regional or network strategy here?**

Deviation from the portfolio mean, across ten utilisation measures:

| Measure | Portfolio mean | Max spread across settlement |
|:---|---:|---:|
| Visits in last year | 1.92 | **0.86%** |
| Claims count | 1.62 | **0.68%** |
| Medication count | 1.23 | **0.14%** |
| Consultation procedures | 0.51 | 0.81% |
| Imaging procedures | 0.51 | 1.05% |
| Days hospitalised (3y) | 0.37 | 8.15% |
| Surgical procedures | 0.16 | 6.20% |

![By settlement](reports/figures/v2_16_consumption_by_settlement.png)

> **Answer:** no. Every high-frequency measure is flat to well under 1%. The only visible deviations
> sit on the rarest events — days hospitalised, surgery — where a mean below 0.4 per member makes
> tiny absolute differences look large in percentage terms. **Where a member lives does not change
> the care they consume.**

---

# §G — Who should we care-manage first?

**Question: where does an intervention budget go?**

| Cohort | Members | % of book | % of total spend | In top cost decile | Spend reached per member |
|:---|---:|---:|---:|---:|---:|
| Hypertensive | 19,742 | 20.4% | **26.8%** | 16.6% | 3,986 |
| 2+ chronic conditions | 15,498 | 16.0% | 24.9% | 22.0% | 4,705 |
| Had a major procedure | 16,433 | 17.0% | 22.7% | 17.5% | 4,054 |
| 4+ visits last year | 14,731 | 15.2% | 21.0% | 18.1% | 4,172 |
| Current smoker | 11,677 | 12.1% | 17.3% | 19.5% | 4,335 |
| Mental health condition | 12,658 | 13.1% | 17.5% | 16.9% | 4,055 |
| **Prior hospitalisation (3y)** | 8,666 | 9.0% | 14.9% | **25.0%** | **5,043** |
| Age 70+ | **8,491** | 8.8% | 11.2% | 15.9% | 3,881 |
| Undiagnosed diabetic | **273** | 0.3% | 0.3% | 11.0% | 3,146 |

![Care management targeting](reports/figures/v2_17_care_management_targeting.png)

> **Answer:** two different plays. **Hypertension** is the biggest pool (26.8% of spend). **Prior
> hospitalisation** is the most concentrated — 25.0% of that cohort lands in the top cost decile and
> it reaches the most spend per member enrolled.
>
> **Correction worth stating plainly:** the undiagnosed-diabetic cohort is **273 members and 0.3% of
> spend**. Part 1 called it "the single most actionable finding" — that was overstated. It is a
> cheap clinical-governance win (the HbA1c value is already on file), not a financial one.

---

# §H — Can members afford us?

**Question: is the contribution structure equitable?**

| Income quintile | Median income | Median premium | Burden † |
|:---|---:|---:|---:|
| Q1 lowest | 13,000 | 467 | **3.96%** |
| Q2 | 23,800 | 468 | 1.99% |
| Q3 | 36,300 | 465 | 1.29% |
| Q4 | 55,200 | 464 | 0.84% |
| Q5 highest | 101,200 | 466 | **0.45%** |

† Burden is the **median of each member's own premium-to-income ratio**, not the two preceding
columns divided. Dividing the medians gives 3.57% for Q1 and a 7.8× ratio; the per-member measure
is the fairer one because income is skewed within every quintile. Both readings give the same
conclusion.

![Burden by quintile](reports/figures/v2_06_affordability_burden.png)

> **Answer:** no. Income rises **7.8×** across the quintiles while median premium is **completely
> flat** at ~466. The burden is therefore **8.8× heavier** on the poorest quintile (7.8× on a ratio-of-medians basis). The mechanism is
> the recovered pricing formula: premium keys off realised cost and network tier, and **income never
> enters the calculation at all.**

---

# §I — Decisions

Each row: **Process → Finding → What it means → Decision.**

| # | Process (how we looked) | Finding (what the data said) | What it means | Decision / suggestion |
|:--|:---|:---|:---|:---|
| 1 | Scanned all 1,326 variable pairs with Cramér's V / η / Pearson | Only 4.8% of pairs are genuine structure; demographic→product is ~0.01 | No demographic segmentation of this book is defensible | **Stop segmenting on region, employment, education, household size and settlement.** Move that analyst effort to clinical and utilisation fields |
| 2 | Ranked all 10 conditions by per-member uplift and by share of spend | Severity spans 1.37×; burden spans 13.5× and tracks prevalence | The sickest individual is not the biggest cost pool | **Prioritise care management by prevalence × cost.** Hypertension first (26.8% of spend), then mental health (17.5%), then arthritis (14.6%) |
| 3 | Sized every candidate cohort by reach, spend share and tail rate | Prior hospitalisation: 25.0% land in the top decile, 5,043 spend reached per member | The most concentrated intervention target in the book | **Build the care-management programme on prior hospitalisation and multi-morbidity** as the entry trigger |
| 4 | Measured median, p90 and p99 cost by age, absolute and against income | Median rises 1.61×; the catastrophe gap is 29% of income at 16–29 and 47% at 70+ | Insurance value is volatility absorption, not expected cost | **Market to the young on catastrophe protection.** Their average cost is low; their downside is not affordable |
| 5 | Indexed cost-share, quality, tenure, churn and utilisation across the tier ladder | Cost-share climbs 1.47×; quality identical at 3.6; Platinum tenure a year *shorter* | Members pay materially more and nothing observable improves | **Either attach a real, measurable benefit to the upper tiers or collapse the ladder.** As it stands the upper tiers are indefensible if a customer asks what they buy |
| 6 | Compared 10 utilisation measures across settlement and region | High-frequency measures flat to under 1%; larger gaps only on the rarest events | Network and geographic strategy are unanswerable here | **Do not fund a regional network initiative on this data.** Acquire provider-level and finer geographic data first |
| 7 | Regressed premium on cost, tier and deductible | `200 + 0.01×Deductible + tier_rate×Cost` reproduces 99.997% of premiums to the cent | Premium is arithmetic on realised cost, not underwriting | **Treat `Annual Premium` as a member contribution, never a risk premium.** Exclude it, `Monthly Premium`, `Total Claims Paid` and `Average Claim Amount` from every model |
| 8 | Compared median premium to median income across quintiles | Income rises 7.8×; premium is flat at ~466 | Burden is 8.8× heavier on the poorest quintile | **Flag to product and compliance.** If contribution is meant to be equitable it must key off income, which it currently does not at all |
| 9 | Tested `Risk Score` reconstructability from clinical inputs | R² = 0.86 from age, chronic count and BP; adds +0.026 to a cost model | An honest input, but largely redundant | **Keep for reporting, drop from modelling** in favour of its own components |
| 10 | Measured cost concentration (Lorenz, deciles) | Top decile = 33.5% of spend, top two = 50.5%, Gini 0.45 | A tenth of the book decides the loss experience | **Size the care-management budget against the top decile**, entered via hospitalisation, multi-morbidity and visit frequency |

---

# §J — What we must collect next

| Priority | Missing data | What it blocks now | What it would unlock |
|:--|:---|:---|:---|
| 1 | **A time dimension** — renewal dates, multi-year history | Persistency, claim development, trend, causality | Real risk modelling, reserving, lifetime value |
| 2 | **Genuine rating factors**, or a definition of what `Annual Premium` is | All pricing-adequacy work, since premium is computed from cost | Loss-ratio analysis that is not circular |
| 3 | **Acquisition data** — channel, sales date, prior cover | Why any segment buys, incl. 12,521 insured unemployed members | Targeted distribution strategy |
| 4 | **Provider IDs and fine geography** | Network strategy, provider steering | Network design — impossible with five flat regions |
| 5 | **Diagnosis dates and severity staging** | Separating newly-diagnosed from long-managed | Care-management triage beyond a binary flag |
| 6 | **Claim-level detail** — line items, service dates | Decomposition beyond member-year totals | Fraud detection, utilisation review, case mix |

> **Governance note.** Several fields behave as though generated independently: conditions co-occur
> at lift ≈ 1.00 with no true comorbidity, smoking does not affect morbidity, and consumption is
> identical across every geography. Before this book informs any production decision, confirm its
> provenance with whoever produced the extract.
