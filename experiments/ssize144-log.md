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
