# Q21: the effect in mediation and simple slopes, clmConfint, null options (round 6, F1 to F13)

In order; failures included.

1. Item 1, design. An expression as mediator, treatment or predictor is put into the formula (its syntax tree) as a data column with the expression's numbers; the shifting of inner variables, the carriers and the second model are gone. effectOf.ts 379 -> 247 lines, mediationProcedures.ts 743 -> 681, moderation.ts 568 -> 565 (1690 -> 1493).
2. An occurrence is the same expression standing by itself: a term, a part of an interaction, the argument of a call, in its own parentheses. Not one inside a longer sum or product (`I(M - pre + C)`): such a term is another held column.
3. Test "expression = column": 44 spellings x 12 random models x 5 functions, texts of the results equal. First runs failed on faults of the test itself (rows missing in the columns; the mediator among its own model's right side). Before the change 47 of 48 tests fail.
4. bits.mjs (Q13): 27330 calls on plain columns, all as 1.49.1. plain.mjs: about 46000 calls with random terms, as before Q21 except the offset text (F12) and `factor(X)` (F3: 265 errors are answers now).
5. Tests of Q13 and Q17 that pin the old rule changed. Those of q2, q9 and p7 pin it too, but were not in the permission: reverted, the change is proposed in older-tests.patch. They fail until it is applied.
6. Item 2. clmConfint, sides decided by points going outwards with bracket and bisection. First version: slow (24 rows with a scale model: 13 s -> 29 s for 140 sets), a false jump at 940018 for a separated fit, and sca.g NaN where the profile levels off. Cause: standard errors of 1e87 as step, and scale parts beyond e^30, where the thresholds have no digits.
7. A cap of the step at 64 was wrong (it ended in "-Infinity" for a fit that is lost): instead no search with a standard error beyond 1e4, scale steps to 30 at most, and an end after 5 points above the level that are short searches. The false jump is NaN with a warning, sca.g -Infinity.
8. A fit without a maximum (code 1) went through the long search too: 60 sets of 24 rows with nominal and scale 28 s for the slowest. Not followed point by point now, and at most 1e5 evaluations for one limit.
9. F10: the covariance of a fit with a category missing in a group is that of the parameters with a finite estimate (generalised inverse).
10. F13: with more than 100 rows the limits of the plain search are taken if each is 0.6 to 1.7 times as far as the Wald limit.
11. F11: pAdjust. lmer and glmer were being changed by somebody else: not touched.
12. test/fix1492-q21-clm.test.ts: on the code before 4 of 5 fail (F8, F9, F10, F11); the F13 test guards the limits, not the time. Times (f13.mjs, "~ g"): n 2000 1194 -> 165 ms (1.49.1 149), n 300 198 -> 31 (30), n 60 105 -> 113 (19); the limits are the same.
13. The infinite limits that k2 and k4 of round 6 count as "hit" (seed 1, sets 7, 9, 17): with the scale coefficient held by an offset in the scale model the statistic is at most 0.53, 0.60 and 0.87, so the scripts' own search stopped short.
14. 108 test files that name the changed functions: 3246 passed, 13 failed, all in q2, q9, p7 (older-tests.patch).
