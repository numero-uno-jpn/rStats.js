# Sample sizes and powers: R's behaviour and the proposed rStats.js API (1.44.0)

Stage 1 of briefs/ssize-144.ja.md. TrialSize 1.4.1 and WebPower 0.9.4 learned from their help pages (as text,
experiments/ssize144-help.R → .txt) and their outputs only (experiments/ssize144-probe1.R to probe4.R and .txt; the
candidate formulas, base R only, in ssize144-fit1.R and fit2.R). EZR 1.71 from the outside reader's answer 2
(experiments/ssize144-ezr-chatgpt-answer2.md), checked against the 7 numbers of the EZR book
(experiments/ssize144-ezr-check.R). Log: experiments/ssize144-log.md.

Notation: z(q) = qnorm(q); za2 = z(1 − alpha/2), za = z(1 − alpha), zb = z(1 − beta), zb2 = z(1 − beta/2).

## 1. TrialSize (every value below reproduces R's to the last digit printed with %.17g)

Every function takes all its arguments positionally, has no defaults, and returns one **unrounded** number.

| function (arguments) | value |
| --- | --- |
| `TwoSampleProportion.Equality(alpha, beta, p1, p2, k)` | (za2 + zb)² (p1q1 + k p2q2) / (p1 − p2)² |
| `TwoSampleProportion.Equivalence(alpha, beta, p1, p2, k, delta, margin)` | (za + zb2)² (p1q1 + k p2q2) / (\|delta\| − margin)² (corrected in stage 2: R does take \|delta\|; see Choice 3) |
| `TwoSampleProportion.NIS(alpha, beta, p1, p2, k, delta, margin)` | (za + zb)² (p1q1 + k p2q2) / (delta − margin)² |
| `TwoSampleMean.Equality(alpha, beta, sigma, k, margin)` | (za2 + zb)² sigma² (1 + k) / margin² |
| `TwoSampleMean.Equivalence(alpha, beta, sigma, k, delta, margin)` | (za + zb2)² sigma² (1 + k) / (delta − \|margin\|)² |
| `TwoSampleMean.NIS(alpha, beta, sigma, k, delta, margin)` | (za + zb)² sigma² (1 + k) / (margin − delta)² |
| `TwoSampleSurvival.Equality(alpha, beta, lam1, lam2, k, ttotal, taccrual, gamma)` | (za2 + zb)² (s1²/k + s2²) / (lam2 − lam1)² |
| `TwoSampleSurvival.Equivalence(…, gamma, margin)` | (za + zb2)² (s1²/k + s2²) / (margin − \|lam1 − lam2\|)² |
| `TwoSampleSurvival.NIS(…, gamma, margin)` | (za + zb)² (s1²/k + s2²) / (lam2 − lam1 − margin)² |
| `Cox.Equality(alpha, beta, loghr, p1, d)` | (za2 + zb)² / (b² p1 (1 − p1) d), b = loghr |
| `Cox.Equivalence(alpha, beta, loghr, p1, d, delta)` | (za + zb2)² / ((delta − \|b\|)² p1 (1 − p1) d) |
| `Cox.NIS(alpha, beta, loghr, p1, d, delta)` | (za + zb)² / ((b − delta)² p1 (1 − p1) d) |
| `McNemar.Test(alpha, beta, psai, paid)` | [za2 (ψ + 1) + zb √((ψ + 1)² − (ψ − 1)² π)]² / ((ψ − 1)² π), ψ = psai, π = paid (Connor 1987) |

qi = 1 − pi. In the proportion functions **p1 − p2 is not used** by Equivalence and NIS: the difference is the
argument `delta` (the help's example passes p1 = 0.75, p2 = 0.8 with delta = 0.2). The survival variance (Chow, Shao
& Wang 2003, sec. 7.2), T = ttotal, T0 = taccrual:

  s²(λ) = λ² [1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ))]^(−1)

(corrected in stage 2: the first version had an extra T0 in the denominator, invisible at T0 = 1; R's values at
T0 = 0.5, 2, 3, 4 agree with this form)

R's survival functions print s1² and s2² (one `[1]` line each) before returning; gamma = 0 gives NaN although the
help says "Assume Uniform patient entry if gamma = 0" (the help's examples pass 0.00001), and gamma = λ gives NaN
(Choice 4). The limits: γ → 0 gives λ² / [1 − (e^(−λ(T−T0)) − e^(−λT)) / (λT0)]; γ → λ gives
λ² / [1 − λ T0 e^(−λT) / (1 − e^(−λT0))].

Which group n is: the mean and proportion values carry (1 + k) and k p2q2, i.e. the size of group 1 when k = n1/n2
(n1 = k n2); the survival values carry s1²/k + s2², the size of group 2. Not uniform in the package; reproduced
as is and stated in each TSDoc.

Sign conventions in R that make a false alternative look feasible (Choice 5): every denominator is squared, so a
non-inferiority call with the true difference on the null side (`TwoSampleMean.NIS(0.05, 0.2, 0.1, 1, 0.05, 0)`,
margin < delta) returns the same n as the mirrored feasible one (49.46), and an equivalence call with
|true difference| ≥ margin (`Cox.Equivalence(0.05, 0.2, log(2), 0.5, 0.8, 0.5)`) returns a finite n (1147.8).

## 2. WebPower

`wp.rmanova(n = NULL, ng = NULL, nm = NULL, f = NULL, nscor = 1, alpha = 0.05, power = NULL, type = 0)`: exactly one
of n, f, power is NULL and is solved for. Result (class "webpower"): n, f, ng, nm, nscor, alpha, power, note
("Power analysis for between-effect test" / within / interaction), method ("Repeated-measures ANOVA analysis"), url.
Power (9 cases, ratio − 1 ≤ 2.2e-16, ssize144-fit1.txt): a noncentral F with λ = f² n nscor and

| type | effect | df1 | df2 |
| --- | --- | --- | --- |
| 0 (default) | between | ng − 1 | n − ng |
| 1 | within | (nm − 1) nscor | (n − ng)(nm − 1) nscor |
| 2 | interaction | (ng − 1)(nm − 1) nscor | (n − ng)(nm − 1) nscor |

nscor scales λ for the between effect too (WebPower's own choice; documented, followed). ng = 1 with type 0 or 2
gives NaN with a warning from qf (df1 = 0). The help's description says "within-effect by default", its argument
list and the outputs say type 0 = between: the outputs are followed.

`wp.correlation(n = NULL, r = NULL, power = NULL, p = 0, rho0 = 0, alpha = 0.05, alternative = c("two.sided",
"less", "greater"))`: result n, r, alpha, power, alternative, method ("Power for correlation"), url. The method (the
outside reader's answer, experiments/ssize144-webpower-chatgpt-answer.md; 18 cases within 3.6e-15 of WebPower's,
ssize144-webpower-check.txt): with m = n − 1 − p and d = n − 3 − p,

  μ = √d [atanh(r) + (r/(2m)) {1 + (5 + r²)/(4m) + (11 + 2r² + 3r⁴)/(8m²)} − atanh(ρ0) − ρ0/(2m)]
  s = √((d/m) [1 + (4 − r²)/(2m) + (22 − 6r² − 3r⁴)/(6m²)])

greater Φ((μ − z(1 − α))/s), less Φ((−μ − z(1 − α))/s), two.sided Φ((μ − z(1 − α/2))/s) + Φ((−μ − z(1 − α/2))/s).
Under the null the power is not alpha (s ≠ 1); followed. One of n, r, power, alpha is solved for by a root search with
R's default tolerance (≈ 1.22e-4): WebPower's solved n = 83.949316617505147 against the tight root 83.949316315923
(3.6e-9), r = 0.38380743139539009 against 0.383815153767 (2.0e-5) (Choice 11). Ranges: n in (4 + p, 1e7); r in (0, 1)
two-sided (the absolute value of a given r is used), (−1, 1) one-sided.

## 3. EZR 1.71 and ReactiveStat: the range to cover (not the numbers)

The owner's decision (2026-12-11): EZR only shows the range to cover; rStats.js does not reproduce EZR's numbers (its
author is a physician, not a statistician). The formulas the outside reader gave (answer 2 and the answer on the power
forms) are kept in experiments/ as the record; where EZR departs from the textbook (two-sided powers without the other
tail; the all-zero tie of the selection design left out) rStats.js does not follow it. Each item is covered by:

| EZR item (ReactiveStat) | rStats.js |
| --- | --- |
| 1 single-arm phase II (A) | `ph2single`, `ph2simon` |
| 2 CI width of a proportion (B) | `epiSssimpleestb` |
| 3 one proportion, size and power (C, D) | `pwrPTest` |
| 4 two proportions, ratio, size and power (E, F, P) | `pwr2p2nTest`, `powerPropTest`, new `twoSampleProportionEquality` |
| 5 two proportions, non-inferiority (G, P) | new `twoSampleProportionNis` (and `epiSsninfb`) |
| 6 selection design (X) | new `selectionDesign` |
| 7 CI width of a mean (H) | `epiSssimpleestc` |
| 8 two means, ratio, size and power (I, J, Q) | `pwrT2nTest`, `powerTTest`, new `twoSampleMeanEquality` |
| 9 two means, non-inferiority (Q) | new `twoSampleMeanNis` |
| 10 paired means (K, L) | `powerTTest` |
| 11 two survival curves with accrual, size and power (M, N, R) | new `twoSampleSurvivalEquality` (size), `powerCT` (power, from the event probabilities) |
| 12 survival non-inferiority (O, R, S) | new `twoSampleSurvivalNis`, `coxNis` |
| − McNemar (U), correlation (V), repeated-measures ANOVA (T), Cox (S) | new `mcnemarSampleSize`, `wpCorrelation`, `wpRmanova`, `coxEquality` and the rest |

## 4. Randomized phase II selection design (Simon, Wittes & Ellenberg 1985)

k arms of n patients; k − 1 arms respond with p, the best with p + D; responses binomial and independent. The
probability of a correct selection: P(X* > max Xi) + Σ_{x=0}^{n} P(X* = x) Σ_{j=1}^{k−1} C(k−1, j) P(Xi = x)^j
P(Xi < x)^(k−1−j) / (j + 1) (ties broken at random). n is the smallest n ≥ 1 reaching the target probability. EZR
leaves out x = 0 (a tie where every arm has no response counts as a failure); rStats.js does not (Choice 9). No R function: the oracle is an
independent brute-force sum in base R (dbinom over every outcome for small n and k).

## 5. rStats.js API (entry /tests, files src/htest/trialSize.ts, webPower.ts, selectionDesign.ts)

- TrialSize: `twoSampleProportionEquality(alpha, beta, p1, p2, k)`, `twoSampleProportionEquivalence(…, delta, margin)`,
  `twoSampleProportionNis`, `twoSampleMeanEquality`, `twoSampleMeanEquivalence`, `twoSampleMeanNis`,
  `twoSampleSurvivalEquality`, `twoSampleSurvivalEquivalence`, `twoSampleSurvivalNis`, `coxEquality`, `coxEquivalence`,
  `coxNis`, `mcnemarSampleSize` (R's `McNemar.Test`; not `mcNemarTest`, which differs from `mcnemarTest` by case
  only). Positional arguments in R's order, one unrounded number returned, nothing printed.
- WebPower: `wpRmanova(options)`, `wpCorrelation(options)` (options as R's arguments; one of n, f/r, power (and alpha
  for wpCorrelation) left out and solved for, tightly); results with R's fields. Scalars only; a degenerate input
  (no between or interaction test with one group, n ≤ ng, nm = 1, nscor outside [1/(nm − 1), 1], |r| ≥ 1, n ≤ 3 + p)
  is an error naming the cause.
- Not an R function: `selectionDesign(options)` (p, D, k, target probability 0.90; or n given → the probability), ties
  broken at random including the all-zero tie.
- The guide's chapter on sample sizes: the table of section 3 (EZR's and ReactiveStat's items → rStats.js).

## 6. Choices (all settled on 2026-12-11; the owner's decisions)

1. Names as in section 5 (camelCase of R's names; NIS → Nis as glm.nb → glmNb; McNemar.Test → mcnemarSampleSize).
2. TrialSize's form as R (positional, sample size only, unrounded).
3. `TwoSampleProportion.Equivalence`: |delta| (Chow's formula). Stage 2 found that R takes |delta| too (probe 2's
   "neg margin" case had negated the margin, not delta): no departure, no difference record, no report.
4. Survival gamma = 0 and gamma = λ: the limits (uniform entry, as the help says); a difference record.
5. A true difference on the null side (NIS) or |true difference| ≥ margin (equivalence): R's value with a warning
   ("the true difference is on the null side: no sample size reaches the power").
6. wpRmanova and wpCorrelation: degenerate inputs an error; scalars only (power curves as a map in the docs).
7. wpCorrelation: the outside reader's formula (checked in R, section 2).
8. EZR (revised after the owner's remark): no functions reproducing EZR; its items covered as in section 3; the only
   new function without an R counterpart is `selectionDesign`.
9. Selection design: ties at random including the all-zero tie; no EZR option.
10. Two-sided powers: both tails (no EZR option).
11. Solved values (wpCorrelation, wpRmanova): solved tightly; the tests compare R's solved values with a tolerance of
    1e-4 relative.
