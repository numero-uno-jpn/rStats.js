# Statistical definition audit

## Purpose and review standard

This report records source-grounded checks of glossary definitions where an incorrect direction, estimand, null hypothesis, design, or method could materially change interpretation. It is separate from translation transcription: a correct locale/source match does not establish that the shared English definition is statistically correct.

For each reviewed entry:
1. identify the producer and result field in rStats.js;
2. inspect the implementation's mathematical definition and sample ordering;
3. distinguish the estimate/estimand from the test statistic and null hypothesis;
4. correct the glossary definition only when the source evidence is unambiguous;
5. preserve locale strings and review status unless a separate translation review justifies a change.

## Corrected: Brunner-Munzel relative effect

**Glossary entry:** `relativeEffect`  
**Source label:** `P(X<Y)+.5*P(X=Y)`  
**Implementation:** `src/htest/brunnerMunzelTest.ts`

### Defect

The previous glossary definition said that the quantity was the probability that an observation from X exceeds one from Y, plus half the tie probability. That reverses the inequality in the displayed formula.

### Source evidence

The implementation's mathematical comment defines the relative effect as

`p = P(X < Y) + P(X = Y)/2`

and the returned result exposes the estimate under the exact name `P(X<Y)+.5*P(X=Y)`. The first sample is X and the second sample is Y. Thus the event counted by the first term is that an observation from Y is greater than an observation from X (for the corresponding independent draws), not the reverse.

The Brunner-Munzel test tests the null value 1/2 for this relative effect. The estimate itself is distinct from the studentized Brunner-Munzel test statistic W and its t-reference inference.

### Correction made

The definition now reads:

> The probability that a randomly selected observation from the second sample (Y) exceeds a randomly selected observation from the first sample (X), plus half the probability of a tie: P(X < Y) + 0.5 P(X = Y). This is the Brunner-Munzel relative effect.

The context now explicitly identifies X as the first sample, Y as the second sample, and 1/2 as the null value tested by the Brunner-Munzel procedure.

No locale translation, runtime source, API JSON, generated file, or test was changed. The translation review status remains `transcribed-not-independently-reviewed`.

## Follow-up audit queue

Continue checking definitions where the mathematical meaning can be reversed or conflated:
- direction and ordering of two-sample contrasts and effect measures;
- odds ratio, risk ratio, rate ratio, and hazard ratio;
- standard error versus standard deviation;
- confidence level versus confidence interval and interval coverage;
- rank-based relative effects versus medians/location shifts;
- exact, mid-p, asymptotic, bootstrap, and permutation inference;
- model coefficient tests versus omnibus/model-comparison tests.

Do not mark a definition reviewed merely because its wording sounds plausible. Record the exact implementation/API evidence and any assumptions required for the interpretation.
