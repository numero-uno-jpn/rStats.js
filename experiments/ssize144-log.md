# 1.44.0 (sample sizes and powers): the log of the experiments

## 2026-12-11, session 74: stage 1 (the specification)

- dev/ssize-1.44 moved onto main ef7bec5b (no conflict).
- The image rstats-oracle-amd64:4.6.2-ssize against 4.6.2: the layers differ from layer 8 on (rebuilt, not cached),
  but every R package of 4.6.2 has the same version and the same "Built" stamp, and R, OpenBLAS 0.3.32, LAPACK and
  extSoftVersion are the same. Added: TrialSize 1.4.1, WebPower 0.9.4 and WebPower's dependencies lavaan 0.7-3,
  pbivnorm 0.6.0, PearsonDS 1.3.2. Debian packages: only gnupg (2.4.8-4ubuntu3.1 → 3.2) and libheif (0.7 → 0.8)
  changed. Ten amd64 oracles (kmeans hclust optimsann emmeans124 metafor135 survival126 ordinal125b r2dtable autoArima
  rmamv135) regenerated with the new image: see below.
- scripts/r-experiment-check.mjs: TrialSize and WebPower allowed (called and help pages read only).
- ssize144-help.R: the help pages of the 13 TrialSize and 2 WebPower functions as text.
- probe1: TrialSize's examples and designed inputs. Every function returns one unrounded number. The proportion
  Equivalence and NIS take the difference from `delta`, not p1 − p2. Means and proportions carry (1 + k) (group 1),
  survival s1²/k + s2² (group 2). gamma = 0 → NaN (the help says uniform entry), gamma = λ → NaN.
- probe2: signs. Proportion Equivalence has no |delta| (a negative delta changes n: 47.6 instead of 132.3); mean,
  survival and Cox equivalence use the absolute value. Survival NIS = (lam2 − lam1 − margin)². The σ² formula
  (Chow sec. 7.2) checked at gamma 0.5 and −0.5 by hand.
- probe3 + fit1: wp.rmanova = noncentral F with λ = f² n nscor and the df of each type: 9 cases exact. wp.correlation:
  Fisher's z misses (1 to 10 %; 0.03 to 1 % with the bias term).
- probe4 + fit2: wp.correlation under the null: power below alpha by O(1/n²); p acts as n − p. Candidate E (Fisher's z
  critical value, exact null t) misses too. Stopped guessing (the designed probes did not separate it in two steps):
  the request to the outside reader experiments/ssize144-webpower-chatgpt-request.md (with EZR's power forms).
- The specification: oracle/ssize144-behaviour.md (Choices 1 to 9, to be confirmed).
- Choices 3, 4, 5 and 9 confirmed by the owner as recommended (2026-12-11); 1, 2, 6, 7 and 8 pending.
- The ten amd64 oracles regenerated with the new image: every value equal; only "generated" (3 files) and the
  timing fields of rmamv135 (E1.big300/big400.seconds) changed (the files restored). The image moved to its own tag:
  rstats-oracle-amd64:4.6.2 = the -ssize image (8e9dddf874d8); the old one kept as 4.6.2-pre144 (3e03878994c5).
  The arm64 image rstats-oracle:4.6.2 has no TrialSize/WebPower: oracle/ssize144.R will carry "# oracle-platform: amd64".
- The outside reader's answer (experiments/ssize144-webpower-chatgpt-answer.md), checked in R
  (ssize144-webpower-check.R → .txt): wp.correlation's formula (Fisher's z with the finite-sample terms of the mean and
  the standard deviation) reproduces 18 cases within 3.6e-15; WebPower's solved n and r carry uniroot's tolerance
  (3.6e-9 and 2.0e-5 relative). EZR's power forms for items 3, 4, 8, 11 give back 0.8 at the unrounded sample size
  (both sidednesses); the paired example 0.929 is power.t.test's 0.928610. Choices 10 and 11 added to the specification.
- Choices 1, 2, 8, 11 confirmed as recommended. Choice 10: the owner noted that EZR's author is a physician, not a statistician (EZR is not the standard); proposed both tails by default with an EZR option, to be confirmed. Choice 6: the owner asked for details.
- Choices 6, 8, 9, 10 settled (the owner, 2026-12-11): EZR only shows the range to cover, its numbers are not reproduced (no ezr* functions, no EZR options); degenerate WebPower inputs are errors, scalars only. Stage 1 done: oracle/ssize144-behaviour.md.

## 2026-12-11, stage 2 (the implementation; an agent, in the worktree ssize144)

- src/htest/trialSize.ts (13 functions), webPower.ts (wpRmanova, wpCorrelation), selectionDesign.ts, exported from
  /tests; oracle/ssize144.R (self-contained: scripts/r-experiment-check.mjs refuses `source()`, so no helper of
  oracle/_*.R; the "url" field of WebPower's results is not recorded either, the checker reading the name as the
  function url(): the test checks the two links of probe 3). 5370 cases: TrialSize 4121, wp.rmanova 788,
  wp.correlation 354, the selection design 107 (a brute force over every outcome with dbinom, k = 2..4).
- In order, what R showed:
  1. The first run of the test: R's TwoSampleProportion.Equivalence takes |delta| (all 40 cases with delta < 0 equal
     the formula with |delta|). Probe 2's "PropEqv neg margin" negated the margin, not delta: Choice 3 (a departure
     with |delta|) rested on that misreading. rStats.js takes |delta| as R does; no difference. A negative margin puts
     the true difference on the null side (|delta| ≥ margin): the warning of Choice 5.
  2. The survival variance as written in the specification (section 1) has an extra T0 in the denominator:
     s²(λ) = λ² [1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ))]^(−1) reproduces R for T0 = 0.5, 2, 3, 4
     (the probes all had T0 = 1 but one, "SurvEq T0=T", which already said so); its γ → 0 limit is the one the
     specification gives, its γ → λ limit is 1 − λ T0 e^(−λT)/(1 − e^(−λT0)) (the specification's lacks T0). The
     closed form is checked in the oracle against integrate() over the entry time (within 1e-9 everywhere).
  3. R's own survival values lose digits near the limits: 1 − exp(−γT0) for a small γT0 and λ − γ near 0. Against the
     corrected formula R is off by 3e-11 (γ = 1e-8), 6e-7 (γ = 1e-12) and up to 2.4e-3 (γ = λ (1 − 1e-12)). The test
     compares rStats.js with the formula at 1e-12 and with R at max(1e-12, 1e-15 / (the smallest of |γT0|, |(λ − γ)T0|)).
  4. wp.rmanova: R's noncentral pf is off by up to 8e-10 absolute (the powers are compared with R at 2e-9 absolute and
     with a Poisson mixture of central beta tails in base R at 1e-12 relative). Two cases (the interaction, ng = nm = 3,
     nscor = 0.7: df1 = 2.8) were 2.6e-11 and 1.5e-10 from the mixture: experiments/ssize144-stage2-pnf.R (R's qf and
     the mixture) and mpmath at 40 digits show that R is right and rStats.js's pbeta(x, a, 1.4) is off by about 7e-11
     relative (b = 1.5 is accurate), and so its central qf and noncentral pf at df1 = 2.8. A defect of pbeta that
     predates 1.44.0; the two cases are listed in the test (1e-9) and the defect is left for its own fix.
  5. wp.correlation: two-sided, R reports and uses |r| (also with rho0 ≠ 0: "formulaSigned" differs, "formula" with
     |r| matches). R stops on n < 4 ("number of observations must be at least 4"), gives the power 1 at r = 1, 0 at
     n = 3 + p and NaN with a warning below: rStats.js errors on all of these (Choice 6; |r| = 1 is an error as the
     specification says, though R's 1 is a sensible limit).
  6. WebPower's solved r and alpha carry uniroot's absolute tolerance 1.22e-4: a correlation of −0.0787 or a level of
     1e-4 differs from the tight root by 2.6e-4 and 20 % relative. The test compares solved values at 1e-4 relative or
     1.3e-4 absolute (the specification's 1e-4 relative alone fails there), and checks that the power at rStats.js's
     root gives the target back within 1e-12.
- rStats.js's departures from R: gamma = 0 and gamma = λ (the limits; R NaN); alpha or beta below 1e-8 (the upper-tail
  quantile); p1 = p2 in the proportion equality (Infinity; R's 0/0 NaN when both are 0 or 1); the null-side warning;
  wpRmanova and wpCorrelation's errors on degenerate inputs (R's NaN, 0 or 1); wpRmanova's solved n is not limited to an
  interval (widened by factors of 10). selectionDesign: added the option nMax (default 10000, an error past it), not
  in the specification; the sum leaves out the best arm's counts with probability below 1e-20.
- Not done here (later stages): docs/ja/r-functions.json (test/rIndexDoc.test.ts's Japanese index fails until the 16
  descriptions are added), the factors and the coverage of the fuzz arrays (test/fuzzCoverage.test.ts:
  briefs/check-1.35.1/factors/tests.json, --write-factors), the demo examples (test/demo.test.ts).

## 2026-12-11, session 74 (after stage 2): the owner's decisions on the agent's questions, and /format

- wpCorrelation: |r| = 1 gives the limit of the power as R (1 on the side of r, 0 on the other; R checked:
  n = 20, r = ±1, every alternative, and rho0 = 0.3). |r| > 1 stays an error.
- TrialSize and mcnemarSampleSize: where z(1 − alpha') + z(1 − beta') is not positive (alpha and beta both near 1, the
  power asked for not above the level), an error (R squares it and returns a number).
- The fixture stays as it is (1.8 MB).
- pbeta at b = 1.4: fixed now, by an agent in its own worktree (dev/pbeta-1.44).
- /format (a defect since 1.39.0, found while updating the guide for JavaScript developers): t.test's formula form
  names its groups ("difference in means between group drug and group placebo", "mean in group drug"), which no fixed
  key of the dictionaries matched, so that the Japanese text read "真のdifference in means between group drug and group
  placeboは 0 と等しくない". The terms now take keys with placeholders ("mean in group {a}"), the matched parts kept;
  both names in the seven locales. The new functions' method and note strings added to the seven locales
  (formatAll's check of every method string).

## 2026-12-11, session 74 (agent): stage 3, the comparisons with R on covering arrays

In order (one agent, worktree .claude/worktrees/ssize144, from d5a6b54d):

1. `node scripts/fuzz-coverage.mjs --write-factors --no-write` gave the machine's factors of the 15 functions, but it
   also rewrote ten other areas' files (the comments of their `$comment` lost, entries reordered) and reordered
   tests.json: all reverted, and the 15 entries appended to briefs/check-1.35.1/factors/tests.json by hand (a one-off
   script). TrialSize's functions take positional arguments only: no option keys, axes [] (axesEdited; the machine's
   sample axes do not apply). wpRmanova and wpCorrelation: the levels edited (error levels where rStats.js or R
   refuses; ng and nm without a default; nm = 1 and nscor > 1 alone; type as the numbers 0, 1, 2 rather than the
   strings; wpCorrelation's alpha with a level "null", the solved alpha; r = ±1 as levels of their own) and the
   forbidden combinations of "exactly one unknown" (two unknowns, and every unknown given).
2. A new area `ssize` (experiments fuzz1351-ssize-trial and fuzz1351-ssize-wp; test/fixtures/fuzz1351/ssize.json), as
   1.43.0's `na`: oracle/fuzz1351.R writes an area's file whole, so the tests area (hours of emulated R) was not run.
3. The arrays (3 seeds each): TrialSize's on extra factors of the arguments (alpha and beta: tiny below 1e-8, small,
   large, near 1; k: 0.25 to 10 and 1e±8; the scale: 1e±100 and 1e±160; p at 0, 1 and within 1e-6; the side of the
   true difference: feasible, the null side, exactly at the margin, a gap of 1e-9; gamma: 0, ±1e-12/T0, at a hazard,
   within 1e-10 of it, negative, large; the accrual equal to the trial or 1e-6 of it; λT from 1e-4 to 60; psai at 1,
   1 ± 1e-6, up to 1e±300), with fz_alone rows: 1606 cases. WebPower's on their options with values drawn per level
   (n from ng + 1 to 1e7; nscor at 1/(nm − 1) and 1; r and rho0 within 1e-12 of ±1; alpha down to 1e-300): 356 cases.
   Every case records `ref`, the specification's formula in base R (TrialSize: expm1, the limits, the upper-tail
   quantile, quotients before squares; WebPower: the Poisson mixture of central beta tails, the correlation formula).
4. First run of the test: 972 of 1606 TrialSize cases differed (most from the tiny and near-1 levels in every array).
   Sorted by cause; the known differences check that rStats.js's value is the reference's and, for the tiny levels
   alone, that R's value is that of R's quantiles.
5. Found and fixed in src/htest/trialSize.ts (full suite run):
   - The survival event probability for gamma T0 ≤ −1: the form 1 + a b takes e^(±γT0) of large arguments and lost
     about |γT0| ε / P (and, beyond γT0 = −700, the logarithms' sum): 2.9e-7 relative at γT0 = −1000 with λT = 1e-4
     (Python's decimal with 120 digits as the truth). Now P = (1 − E) + E λ/s − E (g/s) e^(−gT0) (1 − e^(−λT0)) /
     (1 − e^(−gT0)), g = −γ, s = g + λ, E = e^(−λ(T − T0)): within 3.4e-16 on a grid of γT0 from −1e5 to −1, λT from
     1e-6 to 10, T0/T 1, 0.5, 1e-6.
   - McNemar's c² − π as (c − √π)(c + √π) lost the digits of c − 1 for psai far from 1 and paid near 1 (2e-12 at
     psai = 1e10, paid = 1); now (c − 1)(c + 1) + (1 − π) with c − 1 = 2/(ψ − 1) or 2ψ/(1 − ψ).
   - p1 = p2 (proportion equality) and psai = 1 (McNemar) returned Infinity before the level was checked: a power not
     above the level is now an error there too (the owner's decision applied everywhere).
   Regression cases in test/ssize144.test.ts.
6. Failed attempts on the way: the first reference returned NaN for |γT0| > 700 (no check there); then the limit
   1 − E |γ|/(|γ| + λ) for γT0 < −700, which loses the digits of a small P itself (4.5e-10 against the truth), so it
   is now written as the sum (1 − E) + E λ/(λ + |γ|). The tolerance 2e-16 / P for the shared cancellation of 1 + a b
   at small λT was too tight for R (4.1e-12 at P = 1e-4): 1e-15 / P. R's error near gamma's limits is about
   1e-16 / (x P) (x = the smallest of |γT0|, |(λ − γ)T0|), not 1e-16 / x: one case at x = 1e-8, P = 1e-4 was 2e-5 off.
   McNemar's reference first squared (psai + 1) as R does and was itself 2.5e-12 off at psai = 1e10: rewritten as
   4ψ/(ψ − 1)² + (1 − π). The "negative" gamma level first had no γT0 below −700, so that cause was never met: −1000/T0
   added.
7. Known, by entry (each check named in the test): D1452 (a power not above the level; WebPower's degenerate designs),
   D1451 (the null-side warning), D1450 (gamma at or near 0 and λ), D1453 (WebPower's solved values), D0003 (R's
   noncentral F tail), and to add or extend: the scale beyond the squares' range (NEW-ssize-1), gamma T0 below −700
   (NEW-ssize-2), p1 = p2 at 0 or 1 (NEW-ssize-3), D0163 (levels below 1e-8: TrialSize, McNemar, WebPower), D1452
   (alpha of 0 or 1; |rho0| = 1), D1453 (the range searched: R stops where the root is below its interval or its power
   is NA at the end). No UNRESOLVED.
8. Not fixed (a question for the owner): the survival event probability 1 + a b for γT0 > −1 keeps the cancellation it
   shares with R and the formula: about ε / P relative (4.5e-10 at λT = 1e-6, 1e-12 at λT = 1e-4). A form without it
   exists (P = (1 − E) + E P0, P0 = λ (h(λT0) − h(γT0)) / ((γ − λ) h(γT0)) with h(y) = (1 − e^(−y))/y and the
   divided difference of h computed without cancellation).
9. Results: fuzz1351-ssize-trial 1606 cases, 981 differ from R, all known; fuzz1351-ssize-wp 356 cases, 121 differ, all
   known. Every pair of levels of wpRmanova (222) and wpCorrelation (298) reached; `node scripts/fuzz-coverage.mjs
   --no-write --from-experiments` leaves none of the 15 functions, keys, values or pairs uncovered (todo.json
   unchanged). The full suite passed after the fixes (1078 files, 12304 tests, Node 24).

## 2026-12-12 (agent): the survival event probability without cancellation (the owner's decision on question 1)

- src/htest/trialSize.ts: for γT0 > −1 the event probability is now P = (1 − E) + E P0 with E = e^(−λ(T − T0)) and
  P0 = λT0 · e[0, γT0, λT0] / h(γT0), h(y) = (1 − e^(−y))/y, e[0, a, b] the second divided difference of e^(−x)
  (positive). P0 = λ (h(λT0) − h(γT0)) / ((γ − λ) h(γT0)) was checked against the closed form first (λ = 0.5, γ = 1,
  T0 = 2: 0.46211715726000974 against 0.4621171572600098). The divided difference (expDivDiff2): the points shifted to
  start at the smallest (a factor e^(−x0)), then with 0 ≤ p ≤ q and δ = q − p: the series Σ (−1)^n H_n / (n + 2)! for
  q ≤ 1; [(1 − e^(−p)) − p e^(−p) h(δ)] / (p q) for p ≥ 1/2 (its second term at most 0.77 of the first; it also takes
  p and q close, γ near λ); (h(p) − h(q))/δ otherwise (p < 1/2, q > 1, h(q) at most 0.8 of h(p)). Each regime loses at
  most a factor of about 5. The limits γ = 0 and γ = λ need no case of their own; γT0 beyond 700 and λT0 beyond 700
  need no logarithms (h is 1/y there, e^(−p) underflows to 0). γT0 ≤ −1 keeps the sum of 2026-12-11.
- The grid (Python's decimal, 150 digits, the closed form with the inputs' exact doubles; the error of the sample size
  of twoSampleSurvivalEquality with l2 = 1.7 l1 so that l2 − l1 is exact): λT in {1e-8, 1e-6, 1e-4, 1e-2, 0.5, 1, 5,
  20, 60}, T0/T in {1, 0.5, 1e-3, 1e-6}, γT0 in {−1, −0.999, −0.5, ±1e-6, ±1e-12, 0, 0.3, 1, 3, 30, 700, 1000, 1e5}
  and γ = λ1, λ2, λ(1 ± 1e-10), λ(1 + 1e-6), λ(1 − 1e-3): 900 points.
  Before (HEAD 21f6e772): up to 1.7e8 ulp (3.8e-8 relative) at λT = 1e-8; by λT the worst 1.7e8, 2.0e6, 2.2e4, 127,
  2.3, 1.6, 1.0, 1.1, 1.2 ulp. After: at most 2.2 ulp everywhere (1.1, 1.3, 1.4, 1.9, 1.5, 1.8, 2.2, 1.2, 1.3).
- test/ssize144.test.ts: seven exact values (150 digits) at 1e-15 and the scale 1e±150 at 1e-14.
- test/fuzz1351-ssize-trial.test.ts: R is now compared at 1e-12 throughout (the tolerance 1e-15 / P had covered a
  cancellation shared with rStats.js, which is gone); one more case differs (982 of 1606), R's own 1 + a b at a small
  P, classified under D1450 with a sentence to add. The reasons now name the entries the coordinator added (D1454,
  D1455, D0163, D1450, D1452, D1453).
- The full suite (Node 24) passed: 1078 files, 12305 tests.

## 2026-12-12: the independent code review before the release, and its fixes

A reviewer without the context read `git diff ef7bec5b..HEAD -- src/` (read only). Five findings, all fixed:
1. mcnemarSampleSize checked the level on its numerator instead of z(1 − α/2) + z(1 − β): with ψ far from 1 a
   negative sum passed (`mcnemarSampleSize(0.95, 0.6, 100, 1)` returned 0.00016). Now zSum first, as the others.
2. selectionDesign with more than about 1030 arms: C(k − 1, j) overflowed while a^j underflowed (NaN; solving for n ran
   to nMax and gave a wrong reason). Above 1001 arms the terms are summed in logs; n and nMax below 2^24 (the library's
   limit of one array).
3. The survival functions with γT0 beyond the doubles (1e308 × 10): NaN; now the limit 1 − e^(−λT) (every entry at the
   start of the accrual, followed for the whole trial).
4. format's pattern terms did not match a group name with a line break ((.+?) → ([\s\S]+?)); and a term looked up the
   prototype ("constructor" found a function): own keys only.
5. The TSDoc examples of the survival functions carried the values before the rewrite of the event probability (last
   digits); the error of the level now says "alpha, or alpha/2 for a two-sided test".
Node 22 (full, before the fixes): only test/precleanroomBits' 4 known failures. Linux x86_64 (11 files): all pass but
formatAll's doc examples, whose esbuild service stops under the emulation (known; left to the Mac and the CI).
