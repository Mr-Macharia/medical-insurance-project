/** Chart data helpers.
 *
 * The 11 curated Plotly specs live in /public/charts/*.json (copied from the
 * analysis repo's exports — generated, do not hand-edit). They use Plotly's
 * binary `bdata` array encoding, which plotly.js v3 renders natively.
 */

export type ChartSpec = {
  data: unknown[];
  layout: Record<string, unknown>;
  _meta?: { sql?: string; filters?: string; rows?: number };
};

export type ChartInfo = { id: string; title: string; insight: string };

/** Plain-language insights for a non-technical audience.
 * Mirror of agent/src/tools/charts.py CHART_CATALOG — keep in sync. */
export const CHART_CATALOG: ChartInfo[] = [
  {
    id: "cost_distribution",
    title: "How annual medical cost is distributed",
    insight:
      "Median year costs 2,103; mean is 3,033 because a long tail pulls it up — the most expensive single year was 65,725. On a log scale the spread is symmetric: tail members continue the pattern, they don't break it.",
  },
  {
    id: "cost_concentration_lorenz",
    title: "Cost concentration (Lorenz curve)",
    insight:
      "Top decile carries 33.5% of spend; top two deciles 50.53% (Gini 0.4538). Reaching a tenth of the book reaches a third of the money — that concentration is what makes targeted care fundable. [CM / FIN]",
  },
  {
    id: "cost_drivers_eta2",
    title: "What actually drives cost (effect-size league)",
    insight:
      "Chronic-condition count 8.76%, smoking 2.61%, major procedure 2.16%, age cohort 1.55% — the only four above 1%. Everything demography, plan and tier explains <0.1%; jointly they add -0.000 to R² on log cost. Honest ceiling ~19% on log cost. [ACT]",
  },
  {
    id: "loss_ratio_by_tier",
    title: "Loss ratio by network tier",
    insight:
      "Premium = 200 + 0.01×Deductible + tier_rate×Cost (0.096/0.120/0.144/0.174) reproduces 99.997% of premiums to the cent (max error 0.005, R²=1.000). Loss ratio is circular here — premium is computed FROM cost. [ACT / FIN]",
  },
  {
    id: "age_morbidity_gradient",
    title: "Age x morbidity gradient",
    insight:
      "Six of ten conditions rise with age (hypertension steepest); four are flat. Conditions don't cluster — lift ≈1.00 across all 45 pairs — so multi-morbidity costs by addition, not compounding. [ACT / CM]",
  },
  {
    id: "severity_vs_burden",
    title: "Severity vs portfolio burden",
    insight:
      "Severity barely moves across conditions; burden moves with prevalence. Liver is worst per member (+1,039) yet drives only 2.1% of spend. Hypertension drives 26.8% because it touches 20.4% of the book. Prioritise by prevalence × cost. [CM / ACT]",
  },
  {
    id: "care_management_targeting",
    title: "Care-management targeting map",
    insight:
      "Hospitalised in last 3 years: 9.0% of book, 14.9% of spend, lands in top decile 25.0% of the time (2.5× base) — the precision play. Hypertension: 20.4% / 26.8% / 16.6% — the volume play. Build both, as separate interventions. [CM]",
  },
  {
    id: "cross_subsidy_heatmap",
    title: "Cross-subsidy by age x chronic band",
    insight:
      "Young-and-healthy pay in far more than they cost; older members with conditions cost far more than they pay. The gap is largest between 16-29 with 0 conditions and 70+ with 2+ — the young quietly fund the old.",
  },
  {
    id: "affordability_burden",
    title: "Affordability: premium burden by income quintile",
    insight:
      "Q1 median income 13,000 pays 3.96% of it on premium; Q5 at 101,200 pays 0.45% — the poorest fifth pays ~9× the share the richest fifth pays. Premium never considered income. [FIN / PROD]",
  },
  {
    id: "region_exposure",
    title: "Regional exposure",
    insight:
      "Median cost varies ~2% across five regions; mean chronic-condition count differs in the second decimal. Nothing about the member predicts which region they're in for cost. Where to sell, not what to charge. [NET / ACT]",
  },
  {
    id: "bad_year_by_age",
    title: "Bad-year cost as share of income, by age",
    insight:
      "Catastrophic year (p99) is 29.0% of median income at 16-29, 47.0% at 70+. Even the young face an unaffordable bad year — market catastrophe cover on volatility, not expected cost. [PROD]",
  },
];

export async function fetchChart(id: string): Promise<ChartSpec> {
  const res = await fetch(`/charts/${id}.json`);
  if (!res.ok) throw new Error(`chart ${id}: HTTP ${res.status}`);
  return res.json();
}

/** Parse a tool result that may arrive as a JSON string or an object. */
export function parseToolResult<T>(result: unknown): T | null {
  if (result == null) return null;
  if (typeof result === "object") return result as T;
  if (typeof result === "string") {
    try {
      return JSON.parse(result) as T;
    } catch {
      return null;
    }
  }
  return null;
}
