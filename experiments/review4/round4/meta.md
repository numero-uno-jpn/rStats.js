# Review 16, part meta (commit b4fa9dda)

| id | file:line | fault | status | severity | origin |
|---|---|---|---|---|---|
| M1 | meta/correlationSpace.ts:59,63; meta/rmaMv.ts:1561 | The correlations of a fit (UN, GEN, 3 levels or more, singular) given back as fixed `rho`/`phi` are refused; also rounded to 4 decimals | confirmed | medium (wrong error, ordinary data) | new (mid and old right) |
| M2 | meta/rmaMv.ts:1523, 1561 | UN with a pair of levels that never meets: fixed [.9, null, .9] is refused, since the unidentified correlation is set to 0 and then taken as a fixed value | confirmed | medium (wrong error, false message) | new as an error (mid, old: a value, not at the maximum) |
| M3 | meta/rmaMv.ts:1523, 1550 | The same 0 narrows the FREE fit: the maximum is not reached (25 of 30 chain designs, up to 2.73 in the log-likelihood, estimates or SE up to 0.84 SE or 84 % off), no warning; the confidence limits with it | confirmed | high | older |
| M4 | meta/rmaMv.ts:1632 | UN beside a spatial term (SPGAU, SPEXP): 15 of 59 random fits (CAR fits had no gap) stop below the maximum, by up to 0.30 | confirmed | medium | incomplete repair |
| M5 | meta/rmaMv.ts:1609 | confintRmaMv is 5 to 12 times slower than 1.49.1 and up to 5 times slower than before this round: 19 s for UN 3 levels, k = 30 (1.5 s, mid 6.5 s); 47 s for ONE limit pair of GEN with 3 columns, two rho fixed, k = 23 | confirmed | low (time) | new |

All scripts are in this folder (run `fnm exec --using=v24.19.0 -- node <script>`). `repro.mjs` has M1 and M2 with literal data.

## M1
repro.mjs: 8 studies x 3 outcomes, `f = rmaMv(y, v, {mods: "~ a", random: "~ a | o", struct: "UN", data})` gives rho .96625, .98427, .90555; `rmaMv(..., {rho: f.rho})`:
new "No correlation matrix has the fixed value(s) of rho (struct UN)."; mid and old REML ll 2.254791723276183.
Right value: 2.254791723276167, that of f itself, since fixing parameters at the maximum cannot change it.
b4.mjs: 80 random sets of 10 studies x 3 outcomes: 68 fits are singular, 66 of 80 are refused with the full digits (mid 0, old 0) and 27 of 80 rounded to 4 decimals (mid 0, old 0).
Cause: a fit accepts a determinant of about -2e-12 (validG: diagonal 1 + 1e-12), while `room < -1e-12` refuses, and `room` is the determinant divided by the squared pivots.
The same in the second term (`phi`) and in GEN (b3.mjs 0 300 refit).
A profile is NaN at the estimate itself where the other correlations are fixed: b4.mjs last lines, rho fixed .2 and -.7, estimate .55971: new [-14.6050, -14.5703, NaN], mid [-14.6050, -14.5703, -14.5703].

## M2, M3
repro.mjs, outcomes a and c never in one study. The marginal covariance does not contain rho_ac, so its value cannot matter; [1 .9 r; .9 1 .9; r .9 1] is a correlation matrix for r in [.62, 1].
- `rho: [.9, null, .9]`: new error; mid and old -0.42130 (tau2 left at its start). `rho: [.9, .8, .9]`: -0.37466 in all three, and that is the right value for [.9, null, .9] as well.
- free fit: new -0.69208, rho .9004, .4350: below the -0.37466 reached with rho fixed, so it is no maximum. .9004^2 + .4350^2 = 1: the edge of the matrices with rho_ac = 0.
b2.mjs (16 studies): free fit new -14.96725, own maximum over all correlation matrices -13.53751 at rho 1, .929 (own dense likelihood); beta_c .2963 against about .34. The confidence limits of rho.1 and rho.3 are cut in the same way.
g1.mjs: 30 chain designs (A with B, B with C): 25 below the maximum (old 26), largest gap 2.73.
Remedy to consider: leave such a pair out of the fixed ones in the test and in the space (any completion), report it as 0 if wanted.

## M4
g2.mjs: `random: ["~ x | o", "~ b | g"], struct: ["SPGAU", "UN"]`, 8 x 3 estimates. Seed 9: own likelihood .091 higher at the same range (0), only gamma2 and phi differ (.064, .173, .206 against .068, .173, .173). Seed 3: .304 higher at range 2.23 instead of .80. The own likelihood at rmaMv's estimates agrees with rmaMv's to 1e-13, so the comparison is of two points of one function. The search from other maxima in smooth coordinates is switched off when a range is free.
Older and by the way: SPLIN alone stops at a kink (a2.mjs seed 25: range .5, .355 below the likelihood at range 2; old the same).

## M5
b7.mjs, b6.mjs. The limits themselves are right (see below). A fit itself: 3 to 9 times old, about mid (UN 3 levels k = 145: 950 ms, mid 857, old 347).

## Tested without a fault
- rmaMv UN 2, 3, 4 levels, GEN 2, 3 columns, CS, HCS, DIAG, AR, HAR, CAR, as first and second term, with sigma2, vcalc covariances, moderators, ML and REML, free, partly and fully fixed components, variances 0, correlations +-1 (a1, a2, a3: 579 fits against an own dense likelihood and own multi-start search): log-likelihood to 1e-12, beta and se to 1e-6, no higher point except M3, M4 and spatial ranges; never below old.
- starts by `control` outside the matrices (122 fits): no error.
- profileRmaMv: 160 points against the own maximum with the component fixed, none lower. confintRmaMv: 20 limit pairs, none too near. A limit that changed from old is right: rho.1 lower -0.1273 (old .0264), own profile 0.52 above the cut at 0 (b8.mjs).
- the error for impossible fixed correlations, 4 levels, 260 patterns with rings of fixed pairs, against a search for the largest least eigenvalue: 99 errors, all right.
- rmaGlmm CM.EL ML and EE with a year, a group, both, an empty arm, no events, only events (c1: 170 data sets, own integration): maximum to 1e-6 (one 3e-6), same slopes for year and year - 2010, 5 to 10 times faster than mid; errors only where the likelihood has no finite maximum. UM.FS, UM.RS, CM.AL: 200 fits as mid and old.
- predictRma, predictRmaMv: vector, row, rows, null, "", redundant columns, own column of 1, with robustRma (sandwich and CR2), tau2Levels (d1, f1, e3).
- rma and rmaMv drop the same columns (d2: 4000 designs with powers, dummies, shifted years; exact rank by integers): always the right number of coefficients.
- metagen, metabin, trimfill, metacum, metainf, metaSubgroup, netmeta, rma, predictRma, robustRma (e1, e2: 60 to 250 sets each) equal old, except: trimfill's `side` (documented; the numbers are equal) and tau2 of rare REML fits with two maxima, where new has the higher likelihood (e3: tau2 0, ll -1.1954168, old .00978, -1.1954724).

## Not reached
confintRmaMv of phi beside spatial terms, `cvvc` beside a singular fit, UN with 5 levels or more against the own likelihood, `dist` matrices, `R`, metafor's own behaviour for M2 and M3 (not in the folder).
