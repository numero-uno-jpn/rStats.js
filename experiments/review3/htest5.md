# htest5: mcreg, blandAltman(More), iccPsych, agreement, effectSize, grubbs, fitDensity

All findings are confirmed (run on lib/new.mjs) and all are older than 1.49.2 (old.mjs run for H5-1, H5-4, H5-6 and H5-13, same values; the code of the others is not in the diff).

| id | place | what | severity |
|---|---|---|---|
| H5-1 | mcreg.ts pabaSlopes (`t === -quarter`), pabaBins (same test) | Passing-Bablok, the DEFAULT method: a pair of slope exactly -1 is not recognised in decimal data (-1.0000000000000044): wrong slope, intercept and interval; differs from the same data x 10 | high |
| H5-2 | mcreg.ts equiAnalytic `same()`/`odd` | TS and PBequi analytical SE and interval, even number of slopes: tied slopes missed by rounding; SE differs between decimals and x 10, and between "radian" and "tangent" at the same estimate (up to 2x) | high |
| H5-3 | mcreg.ts cusumOf | points on the line get a sign from rounding: nPos, nNeg, maxCusum wrong, in decimals often, with integers too | medium |
| H5-4 | iccPsych.ts remlCrossed (the search added in 1.49.2) | ICC with missing ratings stops at a wrong local point (rater variance 0): search along one coordinate only. The 1.49.2 repair is incomplete | medium (sparse tables) |
| H5-13 | iccPsych.ts remlCrossed | ICC with missing ratings where the residual is exactly 0 (the raters differ by the same amount in every complete row): the search stops anywhere; ICC1 and ICC2 change with units, origin, row order and rater order, no warning | medium |
| H5-5 | agreement.ts icc, bounds | two-way agreement "average": Satterthwaite df use k with the average coefficient; interval is not the Spearman-Brown image of the single one. As irr | medium |
| H5-6 | fitDensity.ts weibull | fit stops early for data with a small relative spread; sibling of the logistic/cauchy repair of 1.49.2 | medium/low |
| H5-7 | effectSize.ts standardizedDifference | paired, constant difference in decimals: d = 3.9e14 with a finite interval, no warning | medium/low |
| H5-8 | effectSize.ts anovaEffectSize nObs | omegaSquared partial of a model without intercept: N one too large | low |
| H5-9 | grubbs.ts `highest` | tie of both ends decided by rounding: names the lowest in decimals, the highest in integers (documented: the highest) | low |
| H5-10 | agreement.ts kappa2 | one rater constant: z and p are 0 and 1, NaN and NaN, or -4e-8 and 0.99999997 (0/0 by rounding) | low |
| H5-11 | agreement.ts icc, perfect agreement or raters differing by a constant | twoway agreement: F Infinity but df2, p NaN; oneway: bounds NaN | low |
| H5-12 | mcreg.ts pabaInterval, `j < 2e + 1` | very few points and an E > 0: interval reported undefined (with the warning) though its positions exist | low |

## Evidence

H5-1 `mcreg([8.8,6.7,3.8,3.7,6.6,2.8,8.5,7.3],[9.2,6.8,3.6,3.7,5.8,2.7,8,7.2])`: slope 1.04226745804, intercept -0.28948, interval [0.85502, 1.24186]. The same x 10 as integers: 1.03333333333, -2.6 (= -0.26), [0.81579, 1.15789]. Right: 1.0333. The 28 pairs contain one of slope -1 (points 3 and 4: dx -0.1, dy +0.1); Passing and Bablok (1983) leave it out; no slope is below -1 (K = 0); the median of the other 27 is the 14th: neighbours 1.02857, **1.03333**, 1.05128. In doubles that pair's slope is -1.0000000000000044, so it is counted in K (shift 2) and not in E (shift 1). x and y divided by 100 or 1000 give 1.0333 again, by 10 not.
Frequency (n.mjs; one decimal, 3.0 to 9.0, error sd 0.3): slope wrong in 34/300 (n = 10), 63/300 (n = 20), 75/300 (n = 40), 37/300 (n = 100); interval in 38, 105, 164, 140 of 300. An exact rational implementation (b.mjs, BigInt) agrees with the integer result in 1500/1500 and with the decimal one in 1184/1500. "PaBaLarge" is the same (a.mjs). The jackknife and the bootstrap refit with the same function. dx and dy already have the 1e-12 tie rule, but the comparison with -1 has not. The code comment says "as mcr"; not in differences-from-r.md. The negative-correlation branch (+1) uses the same test.

H5-2 x = [47,29,40,63,29,54,73,40], y = [43,29,34,65,31,53,71,36], methodReg "TS": estimate 1 every time, but slope SE 0.18444, interval [0.549, 1.451] (integers, default "radian"); 0.14985, [0.633, 1.367] (integers, "tangent", and also x and y divided by 10). PBequi, x = [56,32,50,24,56,55,54,34], y = [53,30,46,27,58,57,55,40]: SE 0.3002 against 0.1405.
Why: the documented rule is a_ij = 0 for a pair whose slope is the estimate. The two middle slopes are both 1, the estimate is 1, so these pairs are ties; tan(atan(1)) = 1 - 2^-53 makes them untied. `same` allows 1e-12 for an odd number of slopes only. Odd: 0 differences in 772 data sets. Even: slope SE differs decimal/integer in 78/423 (TS radian), 68/423 (TS tangent), 83/405 and 77/405 (PBequi); radian/tangent with the same estimate in 99/160 and 103/146. The code comment says the even case follows mcr deliberately; D1086 says that rStats.js treats decimal ties exactly, which is not so here. In the even case "tangent on integers" follows the rule; the others do not.

H5-3 x = [4.9,3.1,4.6,3,8.8,6.2,5.2,5.5], y = [4.4,3.4,4.3,3.8,9.1,6.5,5.2,6]: cusum {nPos 2, nNeg 3, max 1.2247}; x 10: {3, 4, 2.3094}. Exact: b = 1, a = 0.3, residuals y - x - 0.3 = -0.8, 0, -0.6, 0.5, 0, 0, -0.3, 0.2: 2 above, 3 below, 3 on the line. (nPos, nNeg) against the exact rational values, "radian", cases where the slope is right: n = 20: 53 of 221 decimal, 32 of 221 integer data sets wrong; n = 40: 91 and 63 of 263. mcr may do the same (not known to me). Also ties in the projection are cumulated in row order (documented), so maxCusum can change with the order of rows (2 or 3 of 400 sets).

H5-4 `ICC([[18,NaN],[NaN,-9.1],[-15.9,-5.4],[-5.3,5],[NaN,1.5]])`: variances subject 74.0, rater 0, residual 58.8; ICC2 = ICC3 = 0.557, p 0.125. The two complete rows differ by 10.5 and 10.3, so the raters differ by a constant and the residual is small. The restricted -2 log likelihood computed from the dense covariance matrix (f.mjs) is 36.307 there and 30.573 at subject 215.9, rater 54.1, residual 0.010 (ICC3 near 1, ICC2 about 0.80). Second: `[[NaN,-69.6,-71.5],[27,NaN,28.5],[13.5,NaN,15.3],[-27.7,NaN,NaN]]`: rater 0, residual 1.517 with 33.486, against 31.228 at rater 3.11, residual 0.023. The fix of 1.49.2 looks from the point with rater 0 along each coordinate with the other held; here both must move. 1.49.1 gives the same. Rare: 2 of 231 and 4 of 641 random sparse tables of 3 to 10 subjects were worse than an independent search by more than 1e-4 in the criterion (some of these are the boundary cases of H5-13). Starting the search also from a few points of a grid of (theta_s, theta_r) would find it.
Related, low: with exactly as many ratings as subject and rater effects (one complete row) the residual goes to 0 and F is an arbitrary 5e5 to 1.7e6 that changes with units and origin, without a warning ([[NaN,26],[49,46],[NaN,64],[NaN,35]]).

H5-13 `ICC([[NaN,52],[48,54],[44,NaN],[51,NaN],[46,52],[41,47]])` (p.mjs): all three complete rows differ by 6. ICC2 0.480 (subject 9.33, rater 10.09); data / 10: 0.300; + 1000: 0.370; rows reversed: 0.609; raters exchanged: 0.553. ICC1 0.298, -0.078, 0.080, 0.514, 0.425. None may depend on these. With the residual variance held at 1e-4 or 1e-6 the restricted likelihood (dense covariance matrix) has its optimum at subject 11.600, rater 18.001 (= 6^2/2), ICC2 0.392; the library's points are 0.33 worse in the criterion. Neither a warning nor the "essentially perfect fit" of the complete-data path is given. Small tables of whole-number ratings can have this.

H5-5 Shrout-Fleiss data, `icc(S, {model:"twoway", type:"agreement", unit:"average"})`: [0.03944, 0.92857]. The single interval is [0.018787, 0.761084]; rho_k = k rho_1/(1 + (k-1) rho_1) is increasing, so the interval of rho_k is [0.07114, 0.92723], which is what ICC (psych) gives. The function's own F test respects the identity: r0 = 0.1 single and r0 = 0.3077 average give the same F 2.955693 and df2 7.0211. The bounds take a = k r/(n(1 - r)) with r the average coefficient; with r average the factor is 1 (as in the test), with k it is the single coefficient. The code comment says "with k in both units" and D0497 that irr's interval differs from psych's; it does not say that it is inconsistent. In a simulation (n = 20, k = 4) both have coverage a little under 0.95 (0.937 and 0.922), so this is an inconsistency, not a gain in coverage.

H5-6 `smoothRoc(..., {method:"fitdistr", density:"weibull"})`, controls [2.1,3.4,2.8,5.1,4.4,3.9,2.2,3.3,6.1,4.0] + s, cases [4.4,5.9,6.3,3.8,7.7,8.1,5.5,4.9,9.2,6.6] + s. AUC for s = 200: 0.86584 (independent 0.86584); 500: 0.86776 (0.86585); 1000: 0.87324 (0.86586); 3000: 0.90013 (0.86586); 1e4: 0.90247 (0.86586). Independent: the profile likelihood equation of the shape solved by bisection (i.mjs). Gamma is right to about 2e-5 there; logistic and cauchy no longer depend on unit or origin.

H5-7 `cohensD([5.3,6.1,7.4,8.2],[5.1,5.9,7.2,8.0],{paired:true})`: 3.9e14 [1.0e14, 6.9e14]; the same x 10: Infinity, NaN, NaN. The differences are all 0.2. tTest on data of this kind stops with "data are essentially constant". hedgesG uses the same function.

H5-8 y ~ 0 + x + g, 12 rows: solving the returned omega squared for N gives 13 for both terms; with the intercept 12. The formula (SS - df MSE)/(SS + (N - df) MSE) has N the number of observations; the code takes sum of df + 1. effectsize's behaviour for such fits is not known to me.

H5-9 `grubbsTest([-.4,.4,.2,-.1,.2,.3,.7,.3,-.1,0])`: "lowest value -0.4 is an outlier"; x 10: "highest value 7 is an outlier". Mean 0.15, both ends 0.55 away. G, U and p agree; `opposite` is swapped too.

H5-10 `kappa2(v.map(x => [x, 1]), {weight})`: v of 7 values in 2 categories: 0, z 0, p 1; 13 values in 3 categories, unweighted: 0, NaN, NaN; "equal": -2.6e-16, z -3.8e-8, p 0.99999997. The null variance is exactly 0, so z is undefined in all.

H5-11 `icc([[1,2],[2,3],[3,4]],{model:"twoway",type:"agreement"})`: value 0.667, F Infinity, df2 NaN, p NaN (ICC gives p 0). `icc([[1,1],[2,2],[3,3]])`: 1, bounds NaN.

H5-12 x = [21,26,26,28,24], y = [23,27,22,26,24]: E = 1, 9 other slopes, C = 8: the positions 1 and 9 of the shifted list exist (-0.5 and vertical), -Infinity to Infinity is returned. 281 of 17474 sets of 5 to 12 points.

## Read and tested without a fault
All eight files read whole; every hunk of the diff. The hunks in blandAltmanMore (missing labels, equal means, zou warning), effectSize (checkSample), grubbs (naVectorized), mcreg (jackknife warning), fitDensity (logistic, cauchy) gave no new fault; the hunk of iccPsych is incomplete (H5-4).
- 250 random matrices, x 10 against decimals, rows and raters permuted, + 1000: ICC (both lmer), icc (8 forms), kappa2 (3 weights, swapped raters), kappamFleiss (both, relabelled), blandAltman, blandAltmanRegression, blandAltmanRepeated (3 designs, labels renamed), cronbachAlpha, cohensD, hedgesG (pooled, unpooled, paired, one-sided with mu), grubbsTest. A missing row left in against removed: kappa2, grubbsTest, blandAltmanRepeated, cohensD, hedgesG, mcreg naRm.
- mcreg: integers against exact rational Passing-Bablok (1500), interval positions by definition (17474), x and y exchanged (PaBa, PBequi; reciprocal slope); Deming against direct minimisation; WDeming exchanged with 1/errorRatio and in other units; quantile, Student and BCa bootstrap in decimals and integers for 6 methods.
- blandAltmanRepeated "constant", unbalanced, against the definition; "zou" with mode 2 exchanged.
- etaSquared (partial, plain, generalized with an observed factor) by hand.
- smoothRoc fitdistr: 7 densities at 6 scales.
- By design or documented, not counted: kappa2 sorts numeric ratings as text without `levels` (10 before 2: squared weights 0.0625 against 0.754 in one example, D1492); ICC counts a subject without any rating in n (as psych).

## Not reached
Nested bootstrap and bootstrap-t values; PBequi and TS standard errors against the paper; effect sizes of aov with Error() and of aovEz; the noncentral F and t limits and the "exact" Bland-Altman interval against an independent distribution; MOVER intervals against the paper; partialR and cronbachAlpha with collinear items; pgrubbs and qgrubbs beyond one round trip; typed-array and null inputs; mcr's own output (no R here).
