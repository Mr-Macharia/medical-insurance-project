/** Plain-language overlay for the five production models.
 *
 * Keyed by model_name from /meta/models.json (generated — do not edit). The
 * registry carries the audited facts; this file carries the non-technical
 * wording used by the playground's clickable model cards. When presenting,
 * every claim here is backed by the registry's metrics and audit notes.
 */

export type ModelPlainEnglish = {
  /** One-line "what it is". */
  headline: string;
  /** What the model does, in everyday words. */
  whatItDoes: string;
  /** When you'd reach for it. */
  whenToUse: string;
  /** When you must not. */
  whenNotToUse: string;
  /** What the renewal-legal flag means for this model. */
  renewalMeaning: string;
  /** The registry metrics, translated. */
  metricsExplained: { label: string; explanation: string }[];
  /** Prompt fired into the shared thread by "Ask the copilot about this model". */
  askPrompt: string;
};

export const MODEL_PLAIN: Record<string, ModelPlainEnglish> = {
  costA_gamma: {
    headline: "The cost explainer — recorded year",
    whatItDoes:
      "Predicts how much a member's medical care costs in a year, in money. It reads 48 facts about the member — age, conditions, lifestyle, plan — plus things that only become known as the year unfolds, like how many claims they made.",
    whenToUse:
      "Explaining why last year's costs looked the way they did, and estimating the average cost of groups of similar members — the starting point for a technical premium.",
    whenNotToUse:
      "Because it peeks at what happened during the year, it can't fairly set next year's price — its renewal-safe sibling does that. And it is never for pricing an individual person.",
    renewalMeaning:
      "Not renewal-legal: some of its inputs only exist after the year ends, so using it at renewal would be circular.",
    metricsExplained: [
      {
        label: "Explains ~17% of cost differences",
        explanation:
          "The other ~83% is driven by things no dataset captures — accidents, chance, rare illnesses. That is an honest ceiling, not a broken model.",
      },
      {
        label: "Typical error ≈ 1,762",
        explanation:
          "On an individual member its guess is off by about 1,762 on average — medical costs are genuinely that unpredictable person-to-person.",
      },
      {
        label: "Group totals within ~1.3%",
        explanation:
          "Across large groups of members, its average lands within about 1.3% of reality. Right for groups even when rough for individuals — which is exactly what insurance math needs.",
      },
    ],
    askPrompt:
      "Tell me about the costA_gamma model — what does it predict, how well does it perform, and what should it never be used for?",
  },
  riskB_calibrated: {
    headline: "The early-warning ranker — recorded year",
    whatItDoes:
      "Estimates each member's probability of landing in the most expensive 10% of the book (that's anyone costing more than 6,270 in a year). “Calibrated” means its probabilities are honest: when it says 30%, roughly 3 in 10 members like that really do land in the top 10%.",
    whenToUse:
      "Ranking members for care-management outreach — deciding who most deserves a call from a nurse before their health spirals.",
    whenNotToUse:
      "Never to price, refuse cover, load a premium, or make any decision that disadvantages a member. It also uses during-the-year information, so at renewal its sibling ranker takes over.",
    renewalMeaning:
      "Not renewal-legal: it leans partly on what happened during the year, which isn't knowable when renewal is priced.",
    metricsExplained: [
      {
        label: "Ranks correctly ~79% of the time",
        explanation:
          "Hand it one member who turns out expensive and one who stays cheap, and it flags the expensive one as riskier about 79% of the time. Coin-flipping would score 50%.",
      },
      {
        label: "~1 in 10 members land in the top 10%",
        explanation:
          "That's the base rate — the starting point any honest model must beat, and the reason ranking quality matters more than a single yes/no.",
      },
    ],
    askPrompt:
      "Tell me about the riskB_calibrated model — what does it predict, how good is its ranking, and what must it never be used for?",
  },
  costQ_p90: {
    headline: "The bad-year estimator",
    whatItDoes:
      "Instead of an average year, it estimates a member's bad year: the cost level they'd only exceed about one year in ten. Think of it as a financial weather warning.",
    whenToUse:
      "Planning for the plausible worst case — how much a group of members could cost in a bad year, which is exactly what catastrophe protection products are built on.",
    whenNotToUse:
      "Not for individual pricing. And by design, about one member in ten will exceed its estimate — that's what “bad year” means, not a model failure.",
    renewalMeaning:
      "Renewal-legal: it only reads facts known before the year starts, so it's safe for what-if questions at renewal time.",
    metricsExplained: [
      {
        label: "Aimed at 90%, hit 89.5%",
        explanation:
          "It was built so about 90% of members should come in under its bad-year estimate. In testing, 89.5% did — almost exactly on target, which means its “bad year” really is a once-in-a-decade year.",
      },
    ],
    askPrompt:
      "Tell me about the costQ_p90 model — what is a bad-year (p90) cost, how accurate is the estimate, and what is it used for?",
  },
  costA_renewal_gamma: {
    headline: "The renewal-ready cost model",
    whatItDoes:
      "Predicts a year's medical cost using only facts knowable before the year begins — demographics, diagnosed conditions, plan details — and nothing that happens during the year itself.",
    whenToUse:
      "What-if cost questions at renewal: “what would this group likely cost us next year?” It's the renewal-legal replacement for the recorded-year explainer.",
    whenNotToUse:
      "Still not for pricing individuals. Knowing less than its recorded-year sibling costs it a little accuracy — that trade is the price of playing fair at renewal.",
    renewalMeaning:
      "Renewal-legal: every input is known before the policy year starts, so it can be run honestly when a policy comes up for renewal.",
    metricsExplained: [
      {
        label: "Explains ~16.5% of cost differences — stably",
        explanation:
          "Tested five different ways (cross-validation), it keeps landing on ~16.5% every time. The result is stable, not one lucky data split.",
      },
      {
        label: "Monotonic by construction",
        explanation:
          "More hospitalisations or more conditions can only nudge its estimate up, never down. That defensible shape costs almost nothing: 16.54% versus 16.66% unconstrained.",
      },
    ],
    askPrompt:
      "Tell me about the costA_renewal_gamma model — how is it different from costA_gamma, why does the feature set matter, and how well does it perform?",
  },
  riskB_renewal_calibrated: {
    headline: "The renewal-ready risk ranker",
    whatItDoes:
      "Ranks members by their chance of a top-10% cost year using only pre-year facts, with the same honest, calibrated probabilities as its recorded-year sibling.",
    whenToUse:
      "Choosing care-management candidates at renewal when capacity is fixed: “we can enrol 10% of the book — who should they be?” At 10% capacity, the audited operating point flags everyone scoring 0.235 or higher.",
    whenNotToUse:
      "Not for pricing, refusing cover, or disadvantaging any member — care-management targeting only.",
    renewalMeaning:
      "Renewal-legal: built on the same pre-year feature set as the renewal cost model, so it can be scored at renewal time.",
    metricsExplained: [
      {
        label: "Ranks correctly ~76% of the time",
        explanation:
          "A few points weaker than the recorded-year ranker, because it knows less. That small drop is the honest price of only using facts that would be legitimate at renewal.",
      },
    ],
    askPrompt:
      "Tell me about the riskB_renewal_calibrated model — how does it compare to riskB_calibrated, what is the 0.235 operating threshold, and when should it be used?",
  },
};
