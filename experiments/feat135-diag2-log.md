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
