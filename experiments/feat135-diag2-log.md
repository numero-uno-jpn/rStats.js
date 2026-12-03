# 1.35.0 diagnosis, agreement and power, part 2: the experiments in order

Clean room: only the help pages (printed as text), the public functions' output and papers; no R or package code.
R 4.6.2 in `rstats-oracle:4.6.2` (arm64) and, for the random fixtures, `rstats-oracle-amd64:4.6.2`, with `--network
none --memory 1200m`. mcr 1.3.3.1 and TOSTER 0.8.6 were added to `scripts/r-experiment-check.mjs` (ALLOWED_PACKAGES
and the functions of their help indexes) on 2026-12-03, as recommended while the owner was away (the owner's
confirmation pending).

## 2026-12-03 mcr: LinReg, WLinReg, PaBaLarge, PBequi, TS

1. `feat135-diag2-help1.R` (`.txt`): the help indexes of mcr and TOSTER (for the list of functions in the checker).
   `library(help = ...)` is refused by the checker; `help(package = ..., help_type = "text")` passes.
2. `feat135-diag2-help2.R` (`.txt`): mcreg, mc.linreg, mc.wlinreg, mc.PBequi, mc.paba.LargeData, mc.paba,
   mcr-package. PBequi and TS: "point estimates coincide for both implementations, analytic confidence intervals
   differ slightly"; mc.PBequi returns sez, vartau, covtx, x0, taui with extended output.
3. `feat135-diag2-mcr1.R` (`.txt`): the five methods on 10 and 11 points. Candidates matched at once: LinReg (OLS,
   t on n − 2), WLinReg (weights 1/x², weighted means, s² = Σw r²/(n − 2)), PBequi `median|dy/dx|`, TS `median dy/dx`,
   intercepts `median(y − b x)`. The call of mc.PBequi failed: it is not exported (the help page exists).
4. PBequi/TS analytical intervals (from the output of 3, in JavaScript): the half widths are `qt(0.975, 8) SE` for
   both coefficients; the slope's equals half the difference of two order statistics of the slopes (TS: positions 9
   and 35/36 of 45; PBequi: 10 and 34/35 of the absolute slopes). Tried for the positions: C = z sqrt(n(n−1)(2n+5)/18)
   (21.9), the same with qt (25.8), C from Σ(τ_i)² with and without (n − 1)/(n − 2) and the Daniels-Kendall form of
   Raymaekers and Dufey (2022) as fetched (negative: the definition of τ_i in the summary was not the paper's).
   None gives both 9/35 and 10/34 by one rounding rule. The intercept's SE is not (b0(s_L) − b0(s_U))/(2 q) (0.272 vs
   0.291). Dufey (2020) is not openly available; left out (choice 2 of the behaviour section).
5. `feat135-diag2-mcr2.R` (`.txt`): designed data (ties in x, a negative correlation, 10 slopes, a repeated point,
   n = 3, 4, zero and negative values) for every method, jackknife and bootstrap with a seed. The first run stopped
   at `r@xmean` (jackknife results have no such slot); fixed. Findings: TS leaves vertical pairs out and PBequi
   counts them (from the jackknife's even/odd counts: 0.99999999999999989 = tan of a mean angle vs 1); PBequi with a
   negative correlation is −median|s|; PBequi/TS analytical intervals are NaN for n = 4, 5 and the even data;
   PaBaLarge's interval for n = 4 is arbitrary; WLinReg refuses a zero, accepts negatives; tBoot without nesting
   fails for PBequi, TS, PaBaLarge (NaN SEs).
6. `oracle/mcreg2.R` → `mcreg2` (159 cases, amd64). First comparison: everything matched (1e-13) except the
   resamples' SEs of exact 2-point resamples (R ~1e-15, rStats.js 0: compared relative to the global SE) and the
   PBequi/TS fields rStats.js does not have (xmean = x0, the resamples' analytical SEs). The existing `mcreg`
   fixture's PaBaLarge cases (made in 1.4.0) now match as well.

## 2026-12-03 TOSTER: log_TOST, wilcox_TOST, boot_t_TOST

7. `feat135-diag2-help3.R` (`.txt`): help of log_TOST, wilcox_TOST, boot_t_TOST, boot_log_TOST, ses_calc, rbs. The
   help of rbs: "-1 indicating that all values of the second sample are smaller than the first sample" (the opposite
   of its two-sample output, below).
8. `feat135-diag2-toster1.R` (`.txt`, amd64): every element of the results of log_TOST (two, var.equal, paired, MET,
   one sample: error, null), wilcox_TOST (two, paired, one, one with mu, odds, logodds: error, cstat, MET) and
   boot_t_TOST (three designs, R = 20). Candidates matched by hand: log_TOST = t_TOST of the logs, null only in the
   t-test row; wilcox rb two-sample = 2W/(n1 n2) − 1 and its Fisher-z interval with sqrt((n1 + n2 + 1)/(3 n1 n2))
   (−0.21596, 0.62321 to all digits); the paired interval with the signed-rank SE matched once rb was negated (TOSTER's
   paired rb is −0.5556 where (T+ − T−)/S = 0.5556).
9. `oracle/tosterextra.R` → `tosterExtra` (50 cases). The zeros case: rb = ∓30/55, i.e. the zeros take mid-ranks
   among all 10 and count for neither sum (not dropped: that gives 22/36). The paired case with mu = 1: rb = −0.25
   only with the differences y − x − mu (x − y − mu gives −0.633, x − y gives −0.3); one sample with mu: −1, i.e. −x
   without mu. Two samples with mu: 2W(mu)/(n1 n2) − 1 (x − mu against y). The bounds are not shifted by mu (the
   bound statistics equal those of mu = 0). First comparison of rStats.js: all 50 cases at 1e-12 at once (with the
   chosen differences recomputed).
10. `feat135-diag2-toster2.R`, `toster3.R` (`.txt`, amd64): boot_t_TOST's resamples. Per-replicate `sample(x)`
    then `sample(y)`: no; null-shifted (Efron and Tibshirani 16.2): no; paired `sample(x − y)` per replicate: yes
    (to 3e-17: TOSTER's mean differs in the last bit); one sample: `matrix(sample(x, nB, TRUE), nrow = B)` row means
    (the stream position after the call: 97 = 8 × 12 + 1). Two samples: the same matrices for x then y (288 uniforms
    consumed: 96 for n = 8, about 192 for the rejection sampling of n = 9).
11. `feat135-diag2-toster4.R` (`.txt`, amd64): full results for stud/basic/perc, B = 19 and 50, three designs, and
    var.equal, MET, mu. The replicates were rebuilt in JavaScript with rStats.js's generator (two samples 2e-15,
    paired exact). The Raw SE is sd(raw). The p-values (multiples of 1/B) against candidates: the studentized
    (d* − d̄)/se* counts (as Efron and Tibshirani's) match two samples at B = 19 (10, 1, 1) but give 3 for the upper
    test at B = 50 where R has 2, and 6 for the paired two-sided test where R has 2; (d* − d̄)/se (the observed SE)
    matches one sample and the paired lower/upper tests but not the paired two-sided ones (4 or 8 for R's 2 and 4).
    Stopped here: boot_t_TOST is left for later (the resamples and SE are known; the p-values and the stud interval
    are not).

## 2026-12-03 psych: ICC with missing ratings

12. `oracle/iccmissing.R` → `iccMissing` (12 cases): psych's ICC with missing ratings and a reference refit by lme4
    (bobyqa, rhoend 1e-14). The reference is only about 1e-7 accurate (the complete case: 23/9 as 2.55555546); psych's
    default fit is 1e-3 off in one case. The check is therefore the REML criterion: rStats.js's is not above R's.
13. First implementation (nlminb on θ, then Newton steps with one finite-difference step 1e-4 θ): the components of the
    complete data with an empty row agreed with the closed form to 4e-9 only; the Newton step was refused because the
    central-difference gradient with that step had a truncation error of the size of the gradient itself. With the
    gradient from a step 100 times smaller (and the curvature from the larger): 2e-10. All 12 cases: criterion not
    above R's, components within 1.7e-7 of the tight fit, the six rows within 1.6e-3 of psych.

## 2026-12-03 Regression-based and repeated-measures limits of agreement

14. No reference package: implemented from Bland and Altman (1999, 2007) and checked against the same formulas with R's
    lm and aov (`oracle/loamore.R` → `loaMore`, 16 cases). First comparison: all at 1e-12. The edge check at 2^±1000
    gave NaN (the sums of squares overflow); the data are now scaled by one power of 2 first. lme4's REML components
    of the differences are in the fixture: equal to the ANOVA ones for the balanced case (`bal`), different for the
    unbalanced ones (as expected), 0 for the case with MSB < MSW.

## 2026-12-03 clinfun: group sequential designs

15. `feat135-diag2-gsd1.R` (`.txt`): help page of gsdesign and eight outputs. By hand: the efficacy boundary C t^(-Δ)
    (1.9774·sqrt(2) = 2.7965); the futility boundary θ sqrt(t) − C_f t^(-Δf) with C_f = θ − b_K (from three
    looks: θ = 3.0203, C_f = 0.9968 reproduce 0.72596, 1.46463, 2.02348); the sample sizes are totals; CPS per arm with
    4/(Δ n) for r = 1.
16. `feat135-diag2-gsd2.R` (`.txt`): more forms with the default pmvnorm and with Miwa. The first run referred to the
    functions by name (refused by the checker: they would print their source); rewritten with wrappers. Findings: the
    same efficacy boundary with delta.fb 0.5 and 0 differs in the fourth digit (clinfun's root tolerance), Miwa and
    the default differ from three looks, the default changes between runs (S3 r2: 3.1790 then 3.1811). Unpooled,
    pooled (p̄q̄(1 + 1/r)) and Fleiss-Tytun-Ury's correction for r = 2 matched by hand.
17. Implementation (recursive integration) and `oracle/gsdesign.R` → `gsdesign` (26 cases). rStats.js's two-look α is
    0.05 to 1e-12 by an independent Simpson integral; clinfun's C for two looks gives 0.04999974 (its uniroot), its
    sample sizes 2e-5 off, up to 4e-4 with futility; rStats.js's pmvnorm itself is 3e-8 to 2e-7 off here (lattice
    rule), so it is used only as a loose check for three and four looks. The published Pocock and O'Brien-Fleming
    constants (2 to 5 looks) agree to 3 decimals.
