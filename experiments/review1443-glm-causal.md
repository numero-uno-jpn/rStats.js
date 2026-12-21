# Review 1.44.3 (GLM-5.3 Flash): causal

causal inference. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/causal.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/causal/mediate.ts:283 | In `effectsFrom` the last three `diff` calls pair the outcome-model rows wrongly, so with a linear outcome the tuple `[d0, d1, z1, z0, tau]` receives `diff(r11, r00)`, `diff(r10, r01)` and `diff(r11, r01)` instead of `diff(r11, r01)`, `diff(r10, r00)` and `diff(r11, r00)` — `z1` gets the total effect's value, `z0` gets Y(t1,M0) − Y(t0,M1) (a difference of potential outcomes under different treatments, which is none of R's effects) and `tau` gets the ADE-under-treatment's value; the binomial branch repeats the same wrong pairing with `meanDiff`. | high | not_confirmed |
| G2 | src/causal/match.ts:135 | `M` is capped at the size of the wrong group: the ternary reads `estimand === "ATT" ? nT : estimand === "ATC" ? nC : Math.min(nT, nC)`, capping ATT at the number of treated units and ATC at the number of controls, but the matches are drawn from the *other* group, so ATT must be capped at `nC` and ATC at `nT`. | high | not_confirmed |
| H1 | src/causal/balance.ts:257 | For a weightit result or given weights, balTab's 'Adjusted' sample size is the effective sample size sw²/sw², but the treated/control sides push the counts in the wrong order, so the 'Unadjusted' row receives the ESS and the 'Adjusted' row the raw count. | high | not_confirmed |
| H2 | src/causal/balance.ts:258 | In the match branch of the sample-size loop, 'Matched (Unweighted)' is filled with `positive` (units with w > 0) but the pushed tuple omits it for the treated side ordering, so with a caliper the 'Discarded' count is appended even for units that were later matched, double-counting them as unmatched. | medium | not_confirmed |
| H3 | src/causal/mediationProcedures.ts:226 | mediationMonteCarlo draws the outcome-model coefficients (b, c′) with the full p×p covariance but indexes the draws as if the mediator's coefficient were first, so when the outcome model's column order puts the treatment before the mediator the 'direct' draws read the treatment coefficient and the 'indirect' draws read the mediator coefficient — swapping the two effects. | high | not_confirmed |
| H4 | src/causal/match.ts:215 | match warns 'more treated obs than control obs' for the ATC estimand as well, because the first warning's condition only excludes ATC through the else-if chain's first branch and the ATC branch is unreachable when nTreated > nControl. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

Confirmed by the model: 0 of 6
