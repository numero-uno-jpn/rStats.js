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
| `TwoSampleProportion.Equivalence(alpha, beta, p1, p2, k, delta, margin)` | (za + zb2)² (p1q1 + k p2q2) / (delta − margin)² — **no absolute value of delta** (see Choice 3) |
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

  s²(λ) = λ² [1 + γ e^(−λT) (1 − e^((λ−γ)T0)) / ((1 − e^(−γT0)) (λ − γ) T0)]^(−1)

R's survival functions print s1² and s2² (one `[1]` line each) before returning; gamma = 0 gives NaN although the
help says "Assume Uniform patient entry if gamma = 0" (the help's examples pass 0.00001), and gamma = λ gives NaN
(Choice 4). The limits: γ → 0 gives λ² / [1 − (e^(−λ(T−T0)) − e^(−λT)) / (λT0)]; γ → λ gives
λ² / [1 − λ e^(−λT) / (1 − e^(−λT0))].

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

## 3. EZR 1.71 (answer 2; the book's 7 numbers reproduced)

| EZR item | formula (answer 2) | covered by |
| --- | --- | --- |
| 1 single-arm phase II | clinfun's ph2single / ph2simon | existing `ph2single`, `ph2simon` |
| 2 CI width of a proportion | epi.sssimpleestb, epsilon = width/2 | existing `epiSssimpleestb` |
| 3 one proportion | normal approx., + 2/\|p2 − p1\| with correction, ceiling twice | new |
| 4 two proportions | pooled p̄ under H0, ratio r = N2/N1, + (1 + r)/(r d) with correction; N2 = r N1 not rounded again | new (r = 1 without correction = `powerPropTest`) |
| 5 two proportions, non-inferiority | pooled p̄, denominator (p1 − p2 − δ)², equal groups | new (`epiSsninfb` is another formula) |
| 6 selection design | see section 4 | new |
| 7 CI width of a mean | epi.sssimpleestc | existing `epiSssimpleestc` |
| 8 two means | normal approx. (1 + 1/r)(za + zb)²(σ/Δ)², N2 = r N1 | new (`powerTTest` uses the noncentral t) |
| 9 two means, non-inferiority | 2[(za + zb)σ/(Δ + δ)]² | new (check `epiSsninfc` in stage 2) |
| 10 paired means | power.t.test(type = "paired") | existing `powerTTest` |
| 11 two survival curves | exponential, uniform accrual a, total T, λ = −log S(t)/t; null and alternative variances; N1, N2 rounded separately | new |
| 12 survival non-inferiority | lower limit as a survival rate, Δ = log(λ2/λ3); N1 = ⌈N Q1⌉, N2 = ⌈N Q2⌉ | new |

EZR's power forms (the outside reader's answer, part 2): items 3, 4, 8, 10 and 11 have one (5, 9 and 12 do not). The
two-group items take each group's size; the smaller is the base N and r the ratio of the larger to it. Normal
approximations as the sample-size formulas solved for z_β, with α/k (k = 1 one-sided, 2 two-sided) and **without the
other tail** in the two-sided case; item 3's correction N* = N − 2/|p1 − p0|, item 4's N* = r (N − (1 + r)/(rD)); item
10 is power.t.test(type = "paired") (both tails; the published example 0.929 reproduced: 0.928610). At the unrounded
sample size of items 3, 4, 8 and 11 the power comes back to 0.8 exactly (ssize144-webpower-check.txt). Open: which
proportion goes with which group when group 1 is the larger (answer silent; to check on EZR's screen if needed).

## 4. Randomized phase II selection design (Simon, Wittes & Ellenberg 1985)

k arms of n patients; k − 1 arms respond with p, the best with p + D; responses binomial and independent. The
probability of a correct selection: P(X* > max Xi) + Σ_{x=0}^{n} P(X* = x) Σ_{j=1}^{k−1} C(k−1, j) P(Xi = x)^j
P(Xi < x)^(k−1−j) / (j + 1) (ties broken at random). n is the smallest n ≥ 1 reaching the target probability. EZR
leaves out x = 0 (a tie where every arm has no response counts as a failure; Choice 9). No R function: the oracle is an
independent brute-force sum in base R (dbinom over every outcome for small n and k).

## 5. Proposed rStats.js API (entry /tests, files src/htest/trialSize.ts, webPower.ts, ezrSampleSize.ts)

- TrialSize: `twoSampleProportionEquality(alpha, beta, p1, p2, k)`, `twoSampleProportionEquivalence(…, delta, margin)`,
  `twoSampleProportionNis`, `twoSampleMeanEquality`, `twoSampleMeanEquivalence`, `twoSampleMeanNis`,
  `twoSampleSurvivalEquality`, `twoSampleSurvivalEquivalence`, `twoSampleSurvivalNis`, `coxEquality`, `coxEquivalence`,
  `coxNis`, `mcnemarSampleSize` (R's `McNemar.Test`; not `mcNemarTest`, which differs from `mcnemarTest` by case
  only). Positional arguments in R's order, one unrounded number returned, nothing printed.
- WebPower: `wpRmanova(options)`, `wpCorrelation(options)` (options as R's arguments; one of n, f/r, power left out
  and solved for); results with R's fields.
- EZR (Not an R function): `ezrOneProportion`, `ezrTwoProportions`, `ezrTwoProportionsNoninferiority`,
  `ezrTwoMeans`, `ezrTwoMeansNoninferiority`, `ezrTwoSurvivals`, `ezrTwoSurvivalsNoninferiority`, `selectionDesign`,
  each with an options object named after EZR's screen and a result with EZR's rounded sizes (n1, n2, total) and the
  unrounded value. TSDoc and the guide's chapter map each to EZR's menu item and ReactiveStat's ID.

## 6. Choices (1, 2, 3, 4, 5, 8, 9 and 11 confirmed by the owner as recommended on 2026-12-11; 7 settled by the check in R; 6 and 10 open)

1. Names as in section 5 (camelCase of R's names; NIS → Nis as glm.nb → glmNb; McNemar.Test → mcnemarSampleSize;
   EZR's with the prefix `ezr`).
2. TrialSize's form: as R (positional, sample size only, unrounded). Not a power form (R has none; a later version
   can add it).
3. `TwoSampleProportion.Equivalence` without |delta|: **use |delta|** (Chow's formula, as TrialSize's own mean,
   survival and Cox equivalences do); a difference record, a report to TrialSize's maintainer as a candidate.
4. Survival gamma = 0 and gamma = λ: **use the limits** (uniform entry, as the help says); a difference record.
5. A true difference on the null side (NIS) or |true difference| ≥ margin (equivalence): **R's value with a warning**
   ("the true difference is on the null side: no sample size reaches the power"). Alternatives: Infinity, or R's value
   silently.
6. wpRmanova: degenerate inputs (ng = 1 with type 0 or 2, df ≤ 0) an error instead of NaN; scalars only (WebPower's
   vectors for power curves are a map in the docs).
7. wpCorrelation: the outside reader's formula (checked in R, section 2).
8. EZR's items: the new functions of section 5 for every item whose numbers no existing function gives (3, 4, 5, 8, 9,
   11, 12, 6); the others mapped in the docs.
9. Selection design ties: **random tie-break including the all-zero tie** by default (Simon et al.), and an option
   `ties: "ezr"` that leaves out the all-zero tie to match EZR's screen.
10. EZR's power forms: two-sided without the other tail in EZR. The owner's remark (2026-12-11): EZR's author is a
    physician, not a statistician, so EZR is not to be taken as the standard. Proposed (to be confirmed): both tails by
    default, EZR's one tail through the same option as Choice 9 (`ezr: true` style), and every place where EZR departs
    from the textbook method listed in the TSDoc; the paired item is `powerTTest`.
11. Solved values (wpCorrelation, wpRmanova): solved tightly (not R's 1.22e-4 tolerance); the tests compare R's solved
    values with a tolerance of 1e-4 relative.
