# R11: the review of R10 (2026-12-24)

One independent reviewer read e67aeb611..82ed2284d (src). No high finding; nine others. Copy and calls: scratchpad r33 (work/evidence.mjs).

Repaired: F1 wilcoxTest with infinite observations (two samples): the shifts beyond the last finite difference were not tested. F2 emmeans: the mean of an `offset` argument counted rows of weight 0 (glm, lmer, glmer). F3 counterfactuals averaged over them. F4 a term of the mediator that is a spike between the five values tried (I(M == 0)) was let through. F5 survreg, a stratum of censored observations of one side only: also from the coefficients of the other strata alone, the higher kept (1500 random sets: silent fits below the limit 15 -> 0). F6 covReduce by a formula with a level of rows of weight 0 only: an error since R10. F7 classIntervals "maximum": ties at large origins (the guard 1e-6 -> 1e-3 of the gap). F9 clmm with a missing weight: emmeans took other rows.

Left: F8 clmConfint: NaN with the warning where the fit is at a lower maximum and the limit -Infinity is right (17 of 600 small samples differ from before R10, all inspected of this kind); a matrix of booleans in cor, booleans in variance: NaN, as before.
Kept by rule: a mediator written log(M) beside a term M is accepted (an expression is a column of the data, other terms are held).
