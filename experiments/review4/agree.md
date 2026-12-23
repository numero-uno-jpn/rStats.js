# Review of agree.diff

Runnable evidence: `fnm exec --using=v24.19.0 -- node repro.mjs` in this folder.

| id | file:line | fault | status | severity | kind |
|---|---|---|---|---|---|
| A1 | htest/power.ts:107 (refined), used at solveScale | powerAnovaTest (withinVar) and powerTTest (sd): a small root is still wrong by many orders of magnitude (4e-13 for 3.2e-5) | confirmed | high | incomplete |
| A2 | htest/smoothRoc.ts:158, htest/rocVar.ts:157-158 | the new "not smoothable" check compares rounding noise with 0: AUC 0.617 / a variance instead of the error | confirmed | medium | incomplete |
| A3 | htest/sampleSizeExtra.ts:284 | powerStratify, ssizeStratify: proportions rounded to 2 decimals (6 x 0.17) are now an error | confirmed | low | new |
| A5 | htest/pwr.ts pwrF2Test (f2) | a small solved f2 keeps the absolute tolerance 1.2e-4 | confirmed | low | older; follows D0125/D1631 |

## A1
powerAnovaTest({groups:3,n:40,betweenVar:4e-6,withinVar:null,power:.8}).withinVar = 4e-13 (= betweenVar * 1e-7), no warning.
Right: 3.23699709666e-5. The power depends on withinVar/betweenVar only, and the same call with betweenVar 4 (mm for m) gives
32.36997; put back, 4e-13 has power 1, not 0.8. powerTTest({n:1000,delta:1e-5,sd:null,power:.9}).sd = 1e-12; right 6.8949e-5
(delta 1 gives 6.8949). Same values in 1.49.1.
Cause: uniroot returns the lower end of the interval (x * 1e-7) when the root is below its tolerance, about 1.2e-4. refined()
widens by h = 1e-4 * 8^k while h < 1e8, so at most to 5.5e7 times that end, i.e. 5.5 times betweenVar (or |delta|). A larger
ratio finds no sign change and the end itself is returned. So n = 34 (ratio 5.2) is right, n = 36 (5.5) is wrong. In 400
random designs (n 10-100, 2-5 groups, betweenVar 1e-7 to 1e-3, power .8) 123 are wrong (t21.mjs). betweenVar/delta solved
for use the same code; not seen to fail in the ratios tried (3.6). A power put back into the function would show it.

## A2
r = roc({controls:[-.6,-.6,1.1,-.1,-2.2,-.2,-1.1], cases:[3,1.2,-7.1]},{direction:"<"}): every point inside the unit square
has sensitivity 2/3, so no line of positive slope exists: the documented error. smoothRoc(r).auc = 0.61683790535812,
varRoc(r,{method:"obuchowski"}).value = 0.0349. With fewer points at the same 2/3 ({controls:[1,2,3],cases:[0,5,6]}) the
error comes. The mean of k equal qnorm values is not exactly that value, so sxx is about 1e-32, not 0, and the sign of sxy is
chance. Likewise one specificity: controls [-2.4,4.5,-6.3,-1.8,-5.5], cases [.4,-.3,-.4,0,.7,.3]: AUC 0.8, variance 0.0305.
Of 13918 random curves with all inner points on one value, 961 (7 %) give a number (t23.mjs); 2 to 5 cases or controls.
1.49.1 gives the same AUCs. Compare the points themselves (all equal), not sxx.

## A3
powerStratify(200,1.25,Array(6).fill(.17),Array(6).fill(.5),.6,Array(6).fill(.4)): "'gVec' must sum to 1" (sum 1.02);
1.49.1 gives 0.5083 (exact sixths 0.5018). The same for 7 x 0.14 and 8 x 0.13. The tolerance 0.01 is right for up to about 3
strata; rounding to 2 decimals can add 0.005 per stratum.

## A5
pwrF2Test({u:3,v:100000,power:.8}).f2 = 1.1496e-4, whose power is 0.823; v = 5000: 0.002154, power 0.795. Documented as R's
roots. The refined levels also stop at 2e-4 (documented, D1631): a level of 2.5e-4 comes back as 2.26e-4 (power 0.310 for
0.320) while 1.9e-4 comes back exactly.

## Tested, no fault found
- tTOST, tsumTOST, bootTTOST (glass): coverage of the 90 % interval, 300 samples a cell. Two samples: SD ratio 1/3 to 3,
  n 8 to 60, delta 0 to 2, all four smdCi: 0.84-0.99, most cells 0.87-0.93. Paired: r -0.5 to 0.95, nct/goulet/t: 0.84-0.94.
  The estimate was always inside, except where the result is NaN (n = 2, SD 0). Units, x/y swapped, tsumTOST against tTOST agree.
- power.ts, pwr.ts: every n, effect, power, level put back (250 random designs a function): within 0.017, apart from A1.
  pwrRTest above level 0.5.
- gsdesign: type I error and power against an own recursive Simpson integration, gaps 1e-5 to 0.9, both sides, futility
  (type I within 1e-8, power within 1e-5 in 45 designs; two-sided with the documented futility rule on Z).
- ICC with missing ratings: REML criterion against a direct evaluation from random starts (4504 tables), order, units, origin.
- polychor, polyserial: likelihood by own quadrature, transposed, reversed, near-perfect tables, chi-square.
- mcreg: Passing-Bablok slope from the definition in whole numbers against data / 10, / 100; cusum counts; TS, PBequi;
  coverage; jackknife warning.
- roc formula with missing rows: rocTest (delong, bootstrap both ways, partial, specificity, sensitivity, venkatraman), ciAuc,
  covRoc against rows removed; naRm false. Venkatraman: row order, no ties = 1.49.1 to the bit with p, size with ties.
- Obuchowski variance against numerical derivatives of the area, full and partial; opposite directions; powerRocTest
  (kappa against repeated controls, continuity, solved level, one curve with sizes); partial AUC of smoothed curves, corrected.
- smoothRoc fitdistr: units, origin, order, n; Weibull against an own fit.
- epiSs*: sizes put back, margins, errors; powerCT/ssizeCT pilots with blanks; powerPaired2x2 mirrored; stratify put back.
- blandAltmanRepeated / Regression: blanks and labels missing against rows removed, order, ySubject, origin, dataUsage.
- Typed arrays against arrays in 14 functions of the part (t24.mjs). Pilot data of powerEpi: a blank x2 leaves the subject out of
  the correlation only (as documented); a blank x1 or failureFlag is an explicit error, in 1.49.1 too (t25.mjs).

## Not reached
- mcreg's bootstrap intervals and WDeming/Deming (no numeric hunk of theirs), PBequi standard errors against theory with ties
  (only coverage), powerRocTest with bootstrap variances, the argument-order
  errors (notOptions). No function in this diff takes case weights, so weights of 0 do not arise.
