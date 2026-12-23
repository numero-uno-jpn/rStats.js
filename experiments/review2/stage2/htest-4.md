# htest-4: power and sample size

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| P1 | htest/webPower.ts:333 (and 343) | wpCorrelation, two-sided, rho0 != 0: |r| replaces r, so a negative r is read as positive (power, n and r solving wrong) | confirmed (TSDoc says |r| is used, "as WebPower") | high |
| P2 | htest/sampleSize.ts:455 | powerPaired2x2 non-strict / one-sided with nullOddsRatio != 1: rejection direction taken from pb >= pc, not from the alternative against the null | confirmed (probably same as exact2x2) | high |
| P3 | htest/sampleSize.ts:165-168, 223 | epiSssup* and epiSsequ*: true difference on the null side gives a finite n at the target power, and superiority gives power ~1 for a much worse treatment; no error or warning | confirmed (probably same as epiR) | high |
| P4 | htest/gsdesign.ts:178, 204 | information fractions almost equal (t1 >= 0.9999): boundaries and power less accurate (quadrature panels 0.25 wide, kernel narrower) | confirmed | low |
| P5 | htest/sampleSizeExtra.ts:158-161 | powerEpiInt / ssizeEpiInt accept cell "proportions" p00..p11 that do not sum to 1 | confirmed | low |
| P6 | htest/pwr.ts:907 | pwrChisqTest solving N with w = 0 and power = sigLevel returns the interval end 1.0000000001 (D1466 fixed this for f, f2) | confirmed | low |

## P1
`wpCorrelation({n:100, r:-0.5, rho0:0.3}).power` -> 0.65991 (identical to r = +0.5).
Expected ~1: |atanh(-0.5) - atanh(0.3)| * sqrt(97) = 8.5. Simulation of the Fisher z test (rnorm, 4000 runs) gave 1.000; for r = +0.5 it gave 0.665, matching the library.
`wpCorrelation({r:-0.2, rho0:0.3, power:0.8}).n` -> 690.35; expected about 33 (((1.96+0.84)/0.512)^2 + 3).
`wpCorrelation({n:100, rho0:0.3, power:0.8})` (solve r) searches (0, 1) only: error, although negative r solutions exist.
Cause: `if (alt === "two.sided") r = Math.abs(r)` is valid only when rho0 = 0 (correlationPower is symmetric in r only then). Not in differences-from-r.md.

## P2
`powerPaired2x2(0.4, 0.2, 100, {nullOddsRatio:5}).power` -> 7.2e-7; `{..., alternative:"one.sided"}` -> 2.8e-6; `{..., strict:true}` -> 0.82941.
Here pb/(pb+pc) = 0.667 < null 5/6, so the alternative is in the LOWER direction; rejecting in the correct direction has probability about 0.829 (strict counts both directions, and the upper one is 7e-7). The mirrored call (0.4, 0.2, null 0.2) gives 0.9999994 as expected.
`ssizePaired2x2(0.4, 0.2, 0.8, {nullOddsRatio:5, nmax:300})` -> "does not reach 0.8".
Cause: `const direction = pb >= pc ? 1 : -1;` should compare pAlt with pNull.
Existing fuzz tests list no difference from exact2x2 for nonzero odds ratios, so R likely does the same (not verified here): then it is an R fault to document rather than copy.

## P3
- `epiSssupb(0.5, 0.6, 0, {power:0.8})` -> nTotal 606, power 0.8. The new treatment is worse; P(declare superiority) is about 0 at every n.
- `epiSssupb(0.3, 0.7, 0.05, {n:200}).power` -> 0.99999994; expected Phi((-0.4-0.05)/0.0648 - 1.645) ~ 0.
- `epiSssupc(3, 7, 2, 0.5, {n:200}).power` -> 1.
- `epiSsequb(0.3, 0.6, 0.1, {power:0.8})` -> nTotal 194, power 0.8; the same function `{n:556}` -> power 1.8e-11 (self-contradiction: true difference 0.3 outside margin 0.1).
All with warnings []. Non-inferiority throws "Target power is not reachable" in the same situation (line 168), and the TrialSize functions warn (D1451).
Cause: E = D - delta or delta - |D| is squared for n; superiority power uses |D - delta|. D0658, D0661, D1314 do not cover this.

## P4
`gsdesignNormal([0.999999, 1], 1)`: independent fine midpoint integration gives overall alpha 0.050009 (nominal 0.05) and power 0.800021 (nominal 0.8). At 0.9999: 1.1e-8 / 2.7e-8 off; at 0.999 and below: <= 2e-11. D1074 states about 1e-10. Unusual input.

## P5
`powerEpiInt(1000, 2, 0.5, {p00:1,p01:1,p10:1,p11:1}).power` -> 0.9999999965 (0.9722 with 0.25 each). Expected: error, the four are proportions of one population (sum 1).

## P6
`pwrChisqTest({w:0, df:1, power:0.5, sigLevel:0.5}).N` -> 1.0000000001. Expected the "cannot be determined when 'w' is 0" error: power = level at every N. (Exact coincidence power == sigLevel only.)

## Three swept patterns
Nothing new seen in these files.

## Coverage
Read in full (comments stripped in some): power.ts; pwr.ts (all); sampleSize.ts and sampleSizeExtra.ts (code, most TSDoc skipped); trialSize.ts, webPower.ts, gsdesign.ts (code, TSDoc only where checked); selectionDesign.ts.
Checked and agreeing: TrialSize survival event probability against quadrature (7 settings, incl. gamma 0, negative, large; <= 5e-11); ph2simon against brute-force enumeration (2 settings, all rows); selectionDesign against full enumeration and continuity at k = 1001 boundary; gsdesign K = 2 against independent integration; ssizeCT/powerCT, ssizeEpi, TrialSize mean/proportion/Cox/McNemar formulas against the published forms by reading.
Run: wpCorrelation, wpRmanova, epiSs*, powerPaired2x2, ssizePaired2x2, gsdesignNormal, twoSampleSurvivalEquality, ph2simon, ph2single, selectionDesign, pwrChisqTest, pwrTTest, pwr2pTest, powerTTest, powerStratify, powerEpiInt, ssizeCT, ssizeEpi, powerCT.
Not covered: no numeric check of the noncentral t/F/chi-square powers by hand (they are R-compared and were only read); gsdesignBinomial/Survival, K >= 3 and futility bounds not checked against independent integration; expected sample size and drop-out / design-effect corrections are not offered by these files; CT pilot life table and epiPilot only read; doc examples not run.

Confirmed findings: high 3, medium 0, low 3.
