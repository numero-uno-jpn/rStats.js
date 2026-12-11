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
