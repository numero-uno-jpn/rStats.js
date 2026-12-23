# Q17: log

## Item 1, the definition (written before the code)
The mediator m is the response of the mediator model, a quantity of its own, whatever its spelling. b is the change of the outcome model's linear predictor for one unit more of m with the treatment and every covariate of the two models held; c is the change for one unit more of the treatment with m and the covariates held; a the same in the mediator model.
1. A column of the outcome model *contains m* when, the columns of the data that m does not read held, it is a function of m alone: every term that reads M for a mediator M or log(M); X:I(M - pre) or I((M - pre) * W) for I(M - pre), but neither M nor pre. In numbers: its gradient in the columns that m reads is parallel to that of m in every row. The offset is a column with the coefficient 1. These columns change with m: in proportion, they are counted in b; as another function of m, the caller decides (as in 1.49.1); by an amount that depends on another variable, an interaction, refused.
2. All other columns are covariates. They are held, and m changes alone: b is its coefficient, as for a column of the data with the numbers of m. This is well defined where
   a. the covariates are functions of what the mediator model holds (the same covariates in both models, whatever m is made of): a*b + c is then the coefficient of the treatment without m, an identity of least squares; or
   b. some change of the data moves m and leaves the other columns of the outcome model as they are, unless one of these is m and what the mediator model holds (M beside I(M - pre), with pre in the mediator model: with M held or with pre held, two answers).
   Otherwise (that case, and I(w / h^2) beside w and h that the mediator model lacks) an error that says so.
3. A covariate that interacts one of m's own columns with something m does not read (M:G, X:M beside I(M - pre)) leaves open whether that column is held. It is where the mediator model reads it. If not, it is an error for the columns in which m increases (M of M - pre: the change through M is the usual question), and a covariate for the others (pre:G).
4. c: the columns that contain m are held (treatment pre, mediator I(M - pre): c is the coefficient of pre). With m a column of the data nothing is changed: all others that read the treatment count.
5. simSlopes, johnsonNeyman: the same for the predictor, with the moderator held and no second model.
6. Nothing is evaluated at invented values of the moderator, and only the columns that count are looked at.

What this changes against Q13: there, two spellings of one space of functions had one answer, so that Y ~ X + I(M - pre) + M gave the value of Y ~ X + I(M - pre) + pre. These are two questions (M held, or pre held); renaming the variables turns the first into O1's I(pre - M) + pre, for which the value of the coefficient is right. Both cannot hold. The tests of Q13 for exactly these spellings are therefore changed to the coefficient itself (1.49.1's value, and that of the column D = M - pre).

### In order
- First draft: 2b also asked that the columns of the mediator model stay. That refused bmi ~ X + w with Y ~ X + bmi + h and the like, which 1.49.1, mid and the column all answer alike; narrowed to the case with two answers.

## Item 1, the tests of Q13 (rule 4)
The definition contradicts expected values of test/fix1492-q13-causal.test.ts: that file puts M and pre in one group beside I(M - pre), as if holding the one or the other were the same effect. Commit 298c7be31 had edited those groups; that breaks the rule "never edit an existing expected value", so the file was put back (0bec81f96) and the edit is only a proposal, q13-tests.patch. With the file as it was, 3 of its tests fail. The decision is open.

## Item 2 (O3, O4): clmConfint with a scale part
- Rule: a finite limit is a point whose statistic, minimised from several starts (both neighbours on the profile, the fit, the null of the scale part, a continuation in 16 short steps), is the level. Without a scale part the path is the old one.
- clm-lr.mjs (own multi-start likelihood), seeds 1 to 330, about 306 sets, 1632 limits, before -> after: jumps reported where there is none 15 -> 2 (seeds 117 and 170, limit at 0: probably real, nearer to 0 than the step of the check; not proved); NaN 407 -> 418 (most are fits that did not converge; the added ones were false jumps); time 17 s -> 51 s, slowest set 2.1 s -> 8.8 s (seed 103, n 34).
- clmcase2, x lower 0.0746 -> -0.58795; clmcase, g upper 4.0399 -> 5.9491; clmcase2, g: "jumps" at -99.03 -> no finite limits, no jump.
- n = 200: no scale, same bits; scale ~ g 72 -> 355 ms, ~ x + g 134 -> 379 ms against mid, same bits.
- clmm and polr do not share the code.
- test/fix1492-q17-clm.test.ts: 4 of 4 fail on the code before, pass on the new.

## Item 3
- O7: repaired and tested, but NOT in the tree: test/issue312.test.ts expects the two errors ("'p1' cannot be determined when 'p2' is 0", "'p2' cannot be determined when 'p1' is 1"), and fuzz1351-tests-Bpower lists R's error for p1 = 0 only. O7-proposed.patch has the fix with the changes of both tests and a new test; with it applied 23 files, 241 tests on power pass.
- O8: documented (TSDoc of `lower`). A rule symmetric in y would leave quantreg's limits (Q11: 59 of 700 with ties, 84 of 700 without).
- O9: the hint is back.

## Item 4 (O10)
The generated line and notOptions: null where the position takes options only gives {}. null-options.mjs, 17613 calls f(..., null) over the exports, before -> after: raw "Cannot read properties of null" and the like 5987 -> 3200; 1109 calls now answer as without options; no value changed, none lost. (Most of the calls have arguments that do not fit the function, so the rest is not a count of faults.)
Left: positions that also take data (tTest(x, null), cor(x, null)): null there may be a missing second sample, and stays as it was.

## Scripts of the reviews again (round 5; rounds 3 and 4), now against before Q17
- Differences only where intended: the causal refusals and values, clmConfint, ksTest's text, null options (cb4: raw TypeErrors 315 -> 28). e1, e6, pw, pw2, pw4, rq, rq2 of rounds 3 and 5 count what fits in a time budget or print times, so their totals differ from run to run.
- cb2 (round 5) exits with 1 under a limit of 60 s with either bundle; run to the end it exits with 0 with both, and only the null calls differ.
- ca2 (round 4): `x*scale(z) + x:z` is refused by simSlopes as aliased, as in 1.49.1 (the last repair answered it): the interaction's coefficient is not estimable, the slope is. Left.
- clm7 (round 5): 1 jump left, x at 0, the statistic 0.99 before and 6.15 at the point; 0 bad limits.
- 19 scripts of rounds 3 and 4 were cut off at 12 s and run again to their end (80 s limit): all exit with 0; 18 count what fits in a time budget, so their totals cannot show equality. What does: apart from the generated options line, only causal/effectOf, mediationProcedures, moderation, htest/ksTest (text), models/clm, clmCore, rq (TSDoc) and internal/checkOptions differ from ef16a128d.
