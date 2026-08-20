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
      "Most members cost very little — a typical member's year costs about 2,103 — but a small number of very large bills pulls the average up to 3,033. The biggest single year: 65,725.",
  },
  {
    id: "cost_concentration_lorenz",
    title: "Cost concentration (Lorenz curve)",
    insight:
      "The most expensive 10% of members account for a third of all spending; the top 20% account for half. Managing a small group means managing a big share of the money.",
  },
  {
    id: "cost_drivers_eta2",
    title: "What actually drives cost (effect-size league)",
    insight:
      "How many chronic conditions a member has explains cost better than anything else (about 9% of all differences), then smoking (about 3%). Age, sex, region, and income each explain less than 1%.",
  },
  {
    id: "loss_ratio_by_tier",
    title: "Loss ratio by network tier",
    insight:
      "Caveat: these loss ratios are arithmetic, not a verdict. Premiums in this data were reconstructed by a formula that reproduces 99.997% of premiums exactly, so the 5.18x loss ratio follows from that formula.",
  },
  {
    id: "age_morbidity_gradient",
    title: "Age x morbidity gradient",
    insight:
      "Costs climb as members get older — but how many chronic conditions a member has matters far more than age alone.",
  },
  {
    id: "severity_vs_burden",
    title: "Severity vs clinical burden",
    insight:
      "Members with more chronic conditions don't just claim more often — each individual claim also costs more. The number of conditions is the bigger driver.",
  },
  {
    id: "care_management_targeting",
    title: "Care-management targeting map",
    insight:
      "If you're choosing who gets extra care support, start with members who were hospitalized recently: one in four of them lands among the year's most expensive 10% of members.",
  },
  {
    id: "cross_subsidy_heatmap",
    title: "Cross-subsidy by age x chronic band",
    insight:
      "Young, healthy members pay in far more than they cost; older members with conditions cost far more than they pay. The young and healthy quietly fund the old and sick.",
  },
  {
    id: "affordability_burden",
    title: "Affordability: premium burden by income quintile",
    insight:
      "The premium bites hardest at the bottom: the poorest fifth of members spend about 4% of their income on it — nearly nine times the share the richest fifth pays (about 0.5%).",
  },
  {
    id: "region_exposure",
    title: "Regional exposure",
    insight:
      "Members are spread across all five regions, and almost nothing about cost changes between them — geography explains less than 1% of cost differences.",
  },
  {
    id: "bad_year_by_age",
    title: "Bad-year cost as share of income, by age",
    insight:
      "In the worst 1% of years, a young member's medical bills equal about 29% of their annual income. At 70+, it's almost half a year's income.",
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
