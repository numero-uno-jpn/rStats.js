# Review of lib/src/meta (rStats.js 1.49.2)

| id | file:line | finding | status | severity | age |
|---|---|---|---|---|---|
| M1 | rmaRobust.ts:427 | predictRmaMv with a clubSandwich (CR2) robust fit uses the intercept's Satterthwaite df for every prediction: wrong CI/PI | confirmed | high | older |
| M2 | genq.ts:41-55 | pWeightedChisq: series cut at K terms chosen without regard to the number of weights; cdf far too small (0 for .5) for many unequal weights. Wrong Jackson tau2 interval (default with DL) and GENQM estimate, no warning | confirmed | high (needs about 120+ studies with unequal se) | older |
| M3 | rmaGlmm.ts:624 | CM.EL (OR): saturated Newton undamped from 0 overflows: QE.Wld, QE.LRT, their p and dev NaN, no warning, with a large OR and rare control events | confirmed | medium | older |
| M4 | metaextra.ts:~155 | metaSubgroup: a missing subgroup label (null/NaN) becomes a subgroup of its own | confirmed | medium | older |
| M5 | netmeta.ts:815 (discomb), 866 (netcomb) | `inactive` that names no component is ignored without a word ("placebo" for "Placebo"): other estimates | confirmed (discomb and netcomb, t17.mjs) | medium | older |
| M6 | metagen.ts:283 | metacum/metainf of a fit with no usable study throw "Argument 'level.predict' must be a numeric between 0 and 1." | confirmed | low | NEW in 1.49.2 |
| M7 | metaother.ts:152 | metacont SMD: cancellation in the lgamma difference: se 3 % off at n = 1e7 per group, 15 % at 1e8, study dropped at 1e9 | confirmed | low | older |
| M8 | rmaMv.ts (GEN, CS starts) | a better likelihood exists than the one returned: 1 of 23 random sets each for GEN REML and CS ML; smoothStarts covers UN/HCS/HAR only | confirmed (rare, small samples) | low | not compared with old |
| M9 | rmaGlmm.ts (CM.EL ML) | optimiser stops short: result depends on the moderator's origin and unit (up to 0.07 se of the slope) | confirmed | low | older |
| M10 | metaextra.ts metaSubgroup | methodTau, methodRandomCi, levels ignored without tauCommon (the refit callback decides), no message | confirmed; may be intended | low | not compared |
| M11 | netmeta.ts:704 | pairwise MD: sd 0 in one arm gives a finite se; metacont of this library gives NaN | suspected (inconsistency only) | low | not compared |

## Evidence (scripts in this folder, run on lib/new.mjs and, for age, lib/old.mjs)

**M1** (t8.mjs). 12 clusters of 3, moderator constant in a cluster with one far cluster (z = 10, others 0..0.9).
`predictRmaMv(f, {newmods: [10], robust: robustRma(f, s, {clubSandwich: true})})`: 0.8451, se 0.2110, CI [0.374, 1.316], df 9.888.
The same model with z - 10: the intercept IS that prediction. robustRma gives 0.8451, se 0.2110, df 1.016, CI [-1.735, 3.426].
A prediction cannot depend on the origin of z; the recentred interval is right by the library's own CR2/Satterthwaite rule for the coefficient. The estimate and se agree, only the df is wrong (`robust.ddf[0]`). At a mild point (t5.mjs, z = 2.5): df 7.97, not 9.0. Not in the differences document (D1058 and D1341 are other points). Same numbers in old. metafor asks clubSandwich for the df of each linear combination (from memory). CR1 is right (one df for all).

**M2** (t13, t14, t16.mjs). lambda_i = .1 + 5 i/n (i = 0..n-1), q = sum(lambda) (the mean, so P is a little over .5):

| n | library | Imhof integral, own code | simulation |
|---|---|---|---|
| 50 | 0.534204 | 0.534204 | 0.5345 |
| 150 | 0.519697 | 0.519749 | 0.519 |
| 200 | 0.0636 | 0.5171 | 0.5065 |
| 300 | 1.1e-8 | 0.5140 | 0.513 |
| 700 | 0 | 0.5091 | 0.5095 |

Cause: K = log(1e-17)/log(rho) + 10 ignores the r weights; Ruben's coefficients c_k (they sum to 1) peak at a k that grows with r, so the sum stops before their mass. The K <= 2000 branch never checks that csum reached 1 (c[0] can underflow as well). Fix: go on until 1 - csum is small, or use the Imhof branch otherwise.
Effect (t14.mjs, te_i = .2 + .15 N + se N, se in .05-.5, optionally one precise study with se .02), `metagen(te, se, {methodTau: "DL"})`:

| k | J interval of the library | right (roots by Imhof) |
|---|---|---|
| 100, no precise study | 0, 0.046739 | 0, 0.046739 |
| 120, one precise | 0, 0.24724 | 0.01617, 0.09537 |
| 150, one precise | 0, 0.22358 | 0, 0.06534 |
| 200, no precise study | 0, 0.06851 | 0.00640, 0.06851 |

Simulated P(Q <= q) at the library's upper bound: 0 for the two cases with a precise study (.025 wanted). GENQM (`rma(..., {method: "GENQM", weights: 1/se})`): 0 where the root of P = 1/2 is 0.0277 (k = 150) and 0.0337 (k = 200); 0.0470 for 0.0484 (k = 120).
Limits: 24 sets with k = 40-130 and se ratios 10-20 without a single precise study were all right. BJ and confintRma's GENQ interval use the same function (not run). D1056 reports a failure of R with 200 studies and says rStats.js solves the equation; that is not always so.

**M3** (t1, t2, t16.mjs). `rmaGlmm({measure: "OR", model: "CM.EL", ai: [14,14,10,8,13], bi: [46,31,62,27,41], ci: [7,9,12,6,9], di: [461,281,392,353,366]})`: beta 2.4977, QE.Wld, QE.LRT, QEp.LRT, dev NaN, `warnings: []`. Right, from each table's exact conditional MLE by bisection: QE.LRT 5.00996, QE.Wld 4.97181 (UM.FS gives 5.056). The same code reproduces the library to 12 digits on an ordinary set (0.945934, 0.987461) and its EE beta here (2.495842). No zero cell is needed. Random tables of 5 studies, 20-80 treated and 200-500 controls: control risk .02 gives NaN in 27/60 (OR 5), 43/60 (OR 10), 60/60 (OR 20); risk .10 in none. (At risk .005 some sets also have zero cells.) No finite wrong value was found. Fix: damp the step, or start at the table's log OR.

**M4** (t1, t11.mjs). te .1, .3, -.2, .5 with subgroups ["a","a",null,"b"]: levels a, null, b; df.Q.b = 2, Q.b 9.34 includes the unlabelled study. Same in old. A missing label is no category; 1.49.2 made the like change for the cluster labels of vcalc and robustRma. An error, or leaving the study out, is expected (meta stops, from memory).

**M5** (t1, t11.mjs). `discomb([.1,.2,.3,.25],[.1,.1,.1,.1],["A","B","A+B","A+B"],["Placebo","Placebo","Placebo","A"],["1","2","3","4"],{inactive: "placebo"})`: "Placebo" is estimated as a component (0.0333), A = 0.1167. With "Placebo": A = 0.09, and one more residual df. A name that matches nothing should be an error, as netmeta's own reference group is.

**M6** (t11.mjs). `metacum(metagen([NaN, NaN],[1, 1]))` and `metainf(metabin([0,0],[10,10],[0,0],[10,10],{sm:"OR",method:"Inverse"}))`: old gives NaN rows, new throws the message above about an argument the caller did not give. The empty fit stores NaN in levelPredict and the refit validates it.

**M7** (t2.mjs). Group sizes n, n; means 1, 0; sd 1; expected se sqrt(2/n + 1/(4n)). Ratio library/expected: 1.00001 (1e4), 0.99999 (1e5), 0.9994 (1e6), 1.034 (1e7), 1.155 (1e8), NaN (1e9).

**M8** (t9.mjs). 23 random sets, 4 random starts through `control`. GEN REML, seed 12: ll 0.045 higher at tau2 (.0031, .0622), rho -1 than the returned (0, .0538). CS ML, seed 13: ll 0.47 higher at rho = -1/3 (the lower bound) than the returned rho .73; for CS this is the behaviour D1345 describes. The other eight structures: none.

**M9** (t7, t10.mjs). 7 tables, one moderator: z gives slope -0.6721, ll -22.18421; 3z - 1000 gives (back-transformed) -0.7866, ll -22.18686. Own integration confirms both likelihoods, so the second is not the maximum. Differences above .01 se in 3 of 47 sets, at most .06 se; none in 11 sets with three moderators.

**M10, M11** (t1.mjs). tau2.w is unchanged by `{methodTau: "DL", methodRandomCi: "HK"}`. pairwise MD with sds (0, s) has se 0.3162 from the other arm alone.

## Read and tested without a fault
All files of src/meta were read. Of diff/meta.diff the removed lines and hunk headers were read, the new code in the sources.
- metabin, metacont, metainc, metaprop, metarate, metamean: order of studies, a missing study against a removed one, metainf and metacum steps against refits, over sm, method, 8 tau2 estimators, HK/classic, QP/J/BJ (30 sets).
- metagen against rma (8 estimators, HK, levels, Q-profile); J and BJ limits by simulation (5 studies).
- Egger, Harbord, Peters by weighted least squares; metareg; baujat; trimfill mirrored and shifted; metaSubgroup with tauCommon and HK.
- rmaMh, rmaPeto against metabin and metainc; CMH, Breslow-Day, Tarone by definition; increments only0/if0all/all. (metabin's RD with an increment differs from rmaMh's: the source marks it as meta's rule.)
- rmaGlmm: PLO with a moderator and IRLN against own maximisation; UM.FS a local maximum by integration; CM.EL ML likelihood and se; group swap (UM.FS, CM.EL, CM.AL); QE.LRT of UM.RS by brute force (it does change when the groups are swapped: the model is not symmetric); metapropGlmm.
- rmaMv: beta, vb, ML and REML ll by brute-force GLS for nested, CS+CAR, GEN, SPEXP, SPGAU, SPRAT, UN, HCS, HAR, CS, AR, DIAG, known R; optimum against 300 random points (UN, HCS, HAR, CS, AR, DIAG); row order, missing row; profile limits (drop 3.8415); scale 1e-5 to 1e6; CR1 by definition.
- netmeta with multi-arm studies: common and random estimates, se, Q, tau2 (trace) against GLS in 20 networks; netcomb equal to netmeta when components are treatments; one comparison equal to metagen; netsplit on a loop; netposet; pairwise with a zero cell.
- discomb with multi-arm studies (the 1.49.2 change): Q, df, tau2, components, se against GLS in 15 networks (to 7e-15; old was wrong).
- vcalc with a shared control, types and rho; ranktest.

## Not reached
- cvvc values (the one test fit was on the boundary); HTZ test; CR2 with user weights; multi-component confint for CS/UN.
- decompDesign; netrank by simulation.
- rmaGlmm IRR models against own integration (only invariance), UM.RS estimates with cor, t = 0 person time.
- metacor r = +-1, metabias Begg with a dominating study, Thompson; trimfill `side`/ties.
- vcalc phi, time2, checkpd against brute force; BJ and GENQ intervals with many studies.
- hunk-by-hunk comparison of new.mjs and old.mjs on the changed inputs (only the cases above).
