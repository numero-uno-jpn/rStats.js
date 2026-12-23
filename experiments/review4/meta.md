# meta: review of diff/meta.diff

All cases of the table run in one file: `fnm exec --using=v24.19.0 -- node meta/verify.mjs` (new and old side by side).

| id | file:line | what | status | severity | origin |
|---|---|---|---|---|---|
| M1 | meta/noncentralHypergeometric.ts logIntegrated (Newton for the mode); meta/rmaGlmm.ts:590-720 fitCmEl | rmaGlmm CM.EL (OR, ML): standard error 0 and p 0, or tau2 left on the search grid (exactly 4), estimates and p that change with the moderator's origin | confirmed | high | incomplete repair (tau2 = 4 with se 0 is new, 1.49.1 gave another wrong fit) |
| M2 | models/metaAnalysis.ts:1036 with predictRma, predictRmaMv | intercept:false with an own column of 1 that is not first: newmods rows in the user's column order are read in the moved order; silently wrong prediction | confirmed | high | new |
| M3 | meta/metaextra.ts:468 | metacum / metainf of metapropGlmm stop with "Response is constant" when one step has equal proportions | confirmed | medium | new |
| M4 | internal/newmods.ts checkDroppedColumns | the check for values of dropped moderators passes when the first value is 1: full dummy coding, prediction of level 1 returns level 3 | confirmed | high | incomplete repair |
| M5 | meta/rmaMv.ts:1349 | rmaMv "~ 1 / id" (the same model as rma) takes the lower of two maxima: rma 0, rmaMv 0.127, p 5e-25 against 0.027. DIAG and AR fall short too, HAR once | confirmed | medium | incomplete repair |
| M6 | models/metaAnalysis.ts:745-770 higherMaximum | the larger maximum of tau2 is still missed (metagen, rma) when it is higher by little (screen in steps of 2) or the dip lies below the points looked at | confirmed | medium | incomplete repair |
| M7 | models/metaAnalysis.ts:1965 predictionSe | cubic of a year: rma now fits it, predictRma's se is up to 11 % off | confirmed | medium | incomplete (1.49.1: error) |
| M8 | models/metaAnalysis.ts:886-895 | rma in small units (effects x 1e-3): threshold 1e-5 is absolute, tau2 far from the maximum; higherMaximum sees the higher likelihood and discards it | confirmed | medium | older, declared (D0806) |
| M9 | meta/genq.ts pWeightedChisq | two very unequal weights: error to 1.2e-4 in the tail; no effect seen on the J / BJ limits | confirmed | low | older |
| M10 | models/metaAnalysis.ts:895 | the error "Increase control.maxiter": giving control.maxiter turns the rescue off, so rma that works by default stops with maxiter 1000 | confirmed | low | new, declared |

## Evidence

M1. `rmaGlmm({measure:"OR",model:"CM.EL",ai:[41,11,4,70,51,38],bi:[5,65,33,0,9,12],ci:[6,8,12,12,20,10],di:[18,17,69,41,34,48]})`
gives beta 2.0647, se 0, p 0, tau2 4, ll -19.4119. The conditional likelihood integrated by the trapezoid rule (t16.mjs)
has its maximum -19.2312 at tau2 6.27, beta 2.218, and its curvature at the reported point gives se 0.865, not 0.
Moderator (t14.mjs, verify.mjs M1b): the same 9 studies with x give slope 0.982, se 0.952, p 0.30; with x + 10
(only the intercept may change) slope 0.910, se 7.9e-5, p 0.
Cause (t15.mjs): logIntegrated finds the mode by full Newton steps, which cycle: 39 of 1436 random tables did not
converge in 100 steps, and the log integral is wrong, e.g. table 8/36 v 8/75, eta -2.44, tau 2.52: -230.04, right -3.90
(20001-point trapezoid). It is the fault repaired in this version for the saturated model (rootOfDecreasing), not here.
Of 1342 random data sets without moderators 20 (1.5 %) had a wrong se, ll or maximum (t16.mjs); 4 of 172 stopped with
"singular matrix".

M2. y=[.1,.5,.9,.2,.7,1.1,.4,.8], v=[.02,.05,.03,.04,.02,.06,.03,.05], x=[1,3,5,2,4,6,2,7];
`predictRma(rma(y,v,{mods:x.map(q=>[q,1]),intercept:false}),{newmods:[[4,1]]})`: 0.1826; 1.49.1 0.6356. Right: 0.6356, the
prediction at x = 4 of the same model with intercept:true, and the fitted value of the study with x = 4. rmaMv the same.
`btt` of rmaMv counts the moved columns too (btt:[1]: QM 0.0053, before 8.13), which the documentation covers.

M3. `metacum(metapropGlmm([3,3,3,5],[20,20,20,20]))` and metainf: RangeError "Response is constant"; also metainf of
[1,0,0,0,0]/[10,12,30,40,25] and metacum of [0,0,3,5,2]. 1.49.1 returned every step. glmmStep's comment says a step that
cannot be fitted is NaN, but it throws every RangeError on, and glmer's message is one. (For equal proportions the maximum
is known: tau2 0, the logit of the common proportion.)

M4. Three groups with means .15, .8, 1.5 and all three dummies: the third is dropped.
`predictRma(f,{newmods:[[1,0,0]]})` gives 1.5 (level 3) with no message; right .15 (level 1; also the fitted value of its
studies). [0,1,0] is the new error. predictRmaMv the same. 1.49.1 the same.

M5. q=[.3,1.81,.3,.45], se=[.18,.55,.03,.46]: REML ll at sigma2 0 is -2.7995, at 0.1275 -2.9183 (rmaMv's own fit.stats with
sigma2 fixed). rma: 0; rmaMv(random "~1|id"): 0.12745. 70 of about 18000 random small sets (t4.mjs). DIAG: 0.50 in ll below
the best point of a random-start search (t5.mjs, seed 77), AR 0.75 and 0.02, HAR 0.16.

M6. y=[1.04,-.03,.18,.51,.16,.24,-.04,.45,.17,.57,-.23], se=[.66,.58,.24,.21,.32,.46,1.19,.14,.05,.41,.21], methodTau "ML": tau2 0;
the likelihood at .008873 is .0038 higher (t22.mjs). The random effect is .2014, p 2.9e-6; at the maximum .2326, p .00098.
The screen looks at .0064 and .0128 only. Second case, y=[.82,.19,.19,.16,.62,.3], se=[.25,.33,.26,.07,.43,.16]: maximum at
.00475, .0081 higher; the dip (6.5e-7 deep, at 1.8e-5) is below the points searched for a minimum. Larger losses need
unusual variances (t2.mjs, A: ll 219 lower). About 4 of 11000 random fits.

M7. Years 1991..2019 (12), mods [t, t^2, t^3] (t10.mjs): se at the studies .1301 .0799 .0802 .0798 ..., with t - 2005 .1291 .0755
.0748 .0769 ...; the predictions agree to 1e-5. predictionSe refits only when |mean| > 1000 x the largest deviation.
rmaMv stops on the cubic with "Final variance-covariance matrix not positive definite.".

M8. t1.mjs: with effects x 1e-3 or 1e-6 about 40 % of the fits (deliberately unequal variances) are more than 1e-4 below the maximum in ll, up to several units.
metagen is right.

M9. t7.mjs: P(.001 X1 + X2 <= 200) = .999876, right 1. The J and BJ limits have the right tail probability to 1e-7 (t17.mjs).

## Tested without a fault
- metainf, metacum of metabin (MH, RD, Inverse, Peto), metainc, metacont, metaprop, metarate, metapropGlmm: every step = the function on those rows, random options, missing counts, studlab (1039 sets, t11). trimfill = metagen of the filled data; metagen and trimfill under a change of sign and units 1e-6, 1e6.
- metagen REML / ML against a grid and golden-section maximum, units 1e-6 to 1e6 (apart from M6).
- metaSubgroup tauCommon (options handed on), metareg (vector = matrix = rma, level, missing moderator).
- netmeta, discomb: discomb with every treatment its own component = netmeta (592 networks with multi-arm studies: Q, df, tau2); order, direction, units; a missing arm; decompDesign as 1.49.1.
- pWeightedChisq with 6 to 400 weights against an independent inversion; J / BJ limits for k = 3.
- predictRma after a shift of the moderators (100 to 1e8; z, t, knha; user weights); quadratic of a year; moderators in millions, also rmaMv.
- regtest rma / lm, all predictors but "ni" variants of a fit, with a year as moderator: origin and units.
- CR2 predictions of rmaMv: origin and units, and equal to the intercept's interval of the shifted model.
- confintRmaMv: units 1e-6 to 1e6, and against confintRma PL.
- rmaMv UN, HCS, HAR against random starts: never below 1.49.1.
- metacont SMD either side of 1000 df and to 1e10 per group; escalc (sd 0, negative counts, ai > n1i); leave1out / cumul of rmaMh, rmaPeto; robustRma missing cluster; EE with variance 0; user weights of 0 that make the design singular.

## Not reached
- rmaMv: structures CAR, GEN, spatial; two inner terms; cvvc; profileRmaMv. rmaGlmm UM.FS, UM.RS, CM.AL, IRR, PLO, RR, RD (unchanged code).
- metabias, ranktest, netleague, netposet, netmeasures, netconnection, vcalc rvars: read only. The checks of option names and values: read only, a few tried.
- confintRma PL where the likelihood has two maxima with a deep dip (the set may be two intervals): suspected only, no case found.
