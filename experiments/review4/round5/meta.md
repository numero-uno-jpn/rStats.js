# r21/meta: rmaMv, profileRmaMv, confintRmaMv

| id | file:line | finding | status | severity | kind |
|---|---|---|---|---|---|
| F1 | rmaMvProfile.ts refitAt / confintRmaMv; rmaMv.ts `ranges` | models with a spatial term: the profile is not the maximum over the other components (one start for the range), so limits are wrong: tau2 upper 0.651, right 2.71 | confirmed | medium-high (no warning) | incomplete / older (old, mid same) |
| F2 | rmaMv.ts shrinkToMatrix, correlationSpace.ts completedByVectors | UN with 5 levels, 8 of 10 correlations fixed (2 disjoint pairs free): possible values are multiplied by 0.991 (false warning) or refused | confirmed | low-medium | incomplete (old, mid: error) |
| F3 | rmaMv.ts, `q < 3` branch of `spaces` | CS, HCS: an estimate at -1/(J-1) rounded to 4 decimals (-0.1667 with 7 levels, -0.1429 with 8) is refused; UN takes values rounded to 2 decimals | confirmed | low-medium | new (old gives a fit; mid refuses too) |
| F4 | rmaMv.ts smoothStarts | GEN with 3-4 columns on sparse data: fit 0.16 to 0.30 below the maximum in 4 of 176 sets | confirmed | low | incomplete (old worse, mid same) |
| F5 | rmaMv.ts range starts | one spatial term + `~ 1 / id` (SPLIN): fit 0.012 (tau2 fixed: 0.018, 0.045) below the maximum | confirmed | low | older |
| T1 | - | times against 1.49.1 | measured | - | new |

Evidence: every script is in this folder; run with `fnm exec --using=v24.19.0 -- node <script>`.

## F1 (ev2.mjs, ev3.mjs, t11.mjs, t12.mjs)
A profile at x is the maximum over the other components, so it cannot be below ANY point of the likelihood with that component = x.
- ev2, first set: SPLIN `~ x | reg` + `~ 1 | st`, REML, k = 26. ll -15.1121, cut -17.0329. confintRmaMv({tau2: 1}) gives (0.0316, 0.6511).
  rmaMv with tau2 = 0.65 fixed has ll -16.3939 (range 17.6, sigma2 0.081); profileRmaMv there -17.0283. tau2 = 2: -16.8880 v profile -21.2185.
  With tau2, rho and sigma2 all fixed there (no search) the ll is the same. Plain fits cross the cut at tau2 = 2.71.
- ev2, second set: SPSPH, ML, k = 24: upper limit 0.1572, right 0.1869 (ll at 0.1868 is -17.7342, cut -17.7351).
- ev3: SPLIN + HCS, REML, k = 22: tau2 lower limit 0.01984, right 0.0040 (at 0.01 the profile is -23.0734, a plain fit -22.9343, cut -23.0139). Old 0.0464.
- t11: SPEXP + `~ 1 | g2`, k = 11: profile at tau2 = 0.026 -6.3173, a plain fit -6.1437; lower limit off by 0.025 in ll.
3 of the 5 sets that t12 got through in its time had a wrong limit (seeds 2, 3, 1000). mid was run for ev2 and t11 (same as new), not for ev3.
Cause: refitAt passes the fit's range as rhoInit, so `rangeStarts` is empty and `ranges` holds one range. The repair "beside a spatial term" therefore does not reach the refits.
A plain rmaMv with the component fixed gives the better value.

## F2 (ev1.mjs, t16.mjs, t8.mjs)
rho = [null, .525, .2404, -.7396, -.2603, -.8004, -.1964, .5384, null, -.4301], UN, 5 levels.
With .23 and -.4885 in the two places the matrix is positive definite (least eigenvalue 2.7e-4), so the eight values are possible.
All ten given: accepted unchanged, ll -21.7821. Two null: multiplied by 0.9913 with the warning "No correlation matrix has the fixed value(s)", which is false.
[-.181405, -.591459, -.128101, .883223, .250018, null, -.611416, .214677, null, .34692]: refused; with -.891 and -.512 in the places (least eigenvalue -4.7e-6, within rounding) accepted.
t16: 386 singular or nearly singular sets of 4 and 5 levels: 2 refused, 12 shrunk more than needed (most by little). All sets shrunk by 0.1 % or more or refused have 5 levels and two free pairs.
In t8 also unrounded possible values of rank 2 or 3 were changed: by up to 0.0028 with 5 levels and two free pairs, by up to 6e-5 where some pairs never occur together (patterns theta, k4s). Possible sets of full rank were never changed there.

## F3 (t15.mjs)
7 levels, 6 outer levels, CS: estimate rho -0.166667, ll -47.0527. `rho: -0.1667` -> "No correlation matrix has the fixed value(s) of rho (struct CS)."; 1.49.1: ll -47.0342. Same for HCS and for 8 levels (-0.1429).
The exact value is accepted. The documents call a value below -1/(J-1) an error, but give rounded estimates of a singular fit as accepted (UN, GEN); here 3e-5 of rounding is refused.

## F4 (t3.mjs, t2.mjs, t2b.mjs)
Seeds 51, 75, 343 (GEN 4 columns + `~ 1 | id`), 78 (GEN 3 columns, ML, k = 16). Seed 78: rmaMv -17.5233; with tau2 = .1816, .1019, 2.1715, rho = .9056, -.9997, -.9154 all fixed the library itself gives -17.3047.
In 96 sets of ordinary size (t17: GEN with an intercept and moderators; UN + sigma2) no fit was short.

## F5 (t11.mjs, second set)
SPLIN + `~ 1 | g2`, REML, k = 24: rmaMv -9.35858 (range 2.5); at tau2 .17546, range 2.70001, sigma2 0 the library gives -9.34709. Also ev2, tau2 = 0.4 fixed: plain fit -15.9850, profile -15.9396.

## T1 times, ms, new / mid / old (t14.mjs, t22.mjs, t21.mjs; machine busy)
| model | fit | confint, all | profile of tau2 |
|---|---|---|---|
| UN 2 levels, k 38 | 67 / 65 / 11 | 2352 / 2404 / 139 | 634 / 598 / 118 |
| UN 3, k 55 | 83 / 69 / 19 | 4918 / 22411 / 6014 | 1210 / 2999 / 828 |
| HCS 4, k 74 | 158 / - / 16 | 16587 / - / 2209 | 3586 / - / 401 |
| GEN 2, k 38 | 273 / 680 / 20 | 1230 / 4029 / 518 | 394 / 1271 / 586 |
The path from the nearest point is used only with 3 or more correlations: UN 2 is 17 times and HCS 7 times slower than 1.49.1, with the same ll.
Slowest fit: UN 4 with 3 of 6 correlations fixed + a second UN term, k 35: 8.0 s (mid 11.2 s, old 0.03 s) (t21, seed 100).

## Tested without a fault
- UN with pairs that never occur together (t1, t1b: 400 + 60 fits; chains, rings of 4 to 6, separate groups, stars, wheel, prism, 3 to 6 levels): ll equal to my own maximum over G = L L' from 12 starts (to 1e-4), AIC with the right count, 0 / fixed / warning true. mid and old are often lower.
- Any value given for such a pair changes nothing; level names, order of rows, units 1e-6 and 1e6, origin +45000, a missing row; HCS, CS and DIAG never above UN; estimates given back as rho (2, 3, 4 decimals and exact); the profile at the estimate = llMax (t13: 37 sets, t19: 20 sets with fixed correlations and a second term).
- beta, se and robustRma of a ring of 4 levels against a sandwich by hand; predictRmaMv, cvvc ran sensibly (ev4).
- Fixed correlations: 3 and 4 levels, all or some given, impossible ones refused, the common factor 1 / (1 - least eigenvalue) (t7, t8).
- Profiles and limits, UN and GEN with 3 to 4 levels, full and partial, with and without a second term: 70 components, 552 points of the profile and every limit against my own many-start maximum: none off by more than 1e-4 (t4). 13 very small sets against plain fits (t18).
- CS, HCS, HAR, AR, DIAG, UN limits and profiles, about 65 components (t10): no fault outside F1 and F5; NaN below -1/(J-1) as the documents say.
- UN, GEN, HCS, HAR, DIAG, AR, CS beside a spatial term: 18 fits against 30 starts of my own, none short (t6).
- Ordinary data, 12 structures, 164 fits (t9): 127 equal to old (1e-5), the other 37 all with a higher ll in new. No fit lower, no exception to list.
- Set.forEach callbacks: ranktest, metacum, metabias, trimfill (t19).

## Not reached
anova / ranef (no such function takes an rma.mv fit); R = (PHY) terms; HAR, AR and UN limits beside a spatial term except ev3; limits with two inner terms against my own maximum; 6 and more levels with fixed correlations; netmeta, metainf, netrank, vcalc, cumulRmaMh callback lines (read only); predictRmaMv with missing newmods.
