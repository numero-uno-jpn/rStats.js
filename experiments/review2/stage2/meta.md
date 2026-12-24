# Meta-analysis (lib/src/meta/): review report

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | rmaGlmm.ts:630-631 | CM.EL random effects ends far from the maximum (tau2 1681, should be about 6) | confirmed | high |
| M2 | netmeta.ts:166-178 | 3-arm study with a missing contrast (absent row or NaN): negative weight, se 0 | confirmed | high |
| M3 | netmeta.ts:173-178 | a comparison repeated within a study is counted twice (should be refused) | confirmed | medium |
| M4 | netmeta.ts:788 | discomb/netcomb with multi-arm studies: wrong df.Q.additive and tau2 | confirmed | high |
| M5 | metaextra.ts:164 | metaSubgroup tauCommon drops Hartung-Knapp and levelMa of the refits | confirmed | high |
| M6 | metaextra.ts:439 | metainf/metacum of metapropGlmm pool by inverse variance, not by the GLMM | confirmed | high |
| M7 | metaextra.ts:434-439 | metainf/metacum of metaprop give p-values against 0 where the fit gives none (NaN) | confirmed | medium |
| M8 | rmaMvProfile.ts:226-228 | confintRmaMv upper bound = estimate (or 0) for small-scale data | confirmed | medium |
| M9 | netmeta.ts:583 | decompDesign: a treatment name containing ":" gives df -1 and wrong df | confirmed | medium |
| M10 | vcalc.ts:95,151; rmaRobust.ts:161 | missing cluster labels (null/NaN) are treated as one cluster | confirmed | medium |
| M11 | netmeta.ts:684 | pairwise sm "RD" with events > n returns an estimate | confirmed | medium |
| M12 | rmaMh.ts:546-548 | leave1outRmaMh/cumulRmaMh fail on a fit made from typed arrays | confirmed | low |
| S1 | metaextra.ts:345 | metareg ignores the fit's levelMa (CI at 95 % for a 99 % fit) | suspected | medium |
| S2 | rmaRobust.ts (predictRmaMv, df) | with `robust` (CR2), uses robust.ddf[0] for every prediction | suspected | low |

## Confirmed findings

M1. `rmaGlmm({measure:"OR",model:"CM.EL",ai:[45,5,30,10,25],bi:[5,45,20,40,25],ci:[5,40,10,30,24],di:[45,10,40,20,26]})`
- Output: tau2 1680.6, se 18.3, ll -30.12, no warning.
- Expected: tau2 near 6-7. Brute-force integration of the same likelihood gives -30.12 at the returned point but -19.14 at beta 0.2, tau2 6.25. UM.FS gives tau2 7.46.
- Same with the first 3 studies (tau2 2508) or 4 (3931); also other tables with zero cells (840 to 5352).
- Cause: a single BFGS run from tau 0.3 on (beta, tau); the result is compared only with tau = 0. No convergence check.

M2. `netmeta([.1,.3,.5],[.2,.25,.2],["A","A","A"],["B","C","B"],["s1","s1","s2"])`
- Output: seTE.common A-B = 0, A-C = 0; netrank B 0.5, A 0.001. No warning. In a 4-row example w.common was [-88.9, 88.9, 25, 25].
- Expected: an error (s1 has 3 arms but 2 of its 3 comparisons); no standard error can be 0 with positive seTE.
- Cause: contrastWeights leaves the missing V[a][b] at 0, i.e. reads the missing pair's variance as 0. D1346 describes leaving a NaN contrast out "as for a two-arm study", not this result. A user giving only the comparisons with control hits it.

M3. `netmeta([.1,.1,.5],[.2,.2,.2],["A","A","A"],["B","B","B"],["s1","s1","s2"])`
- Output: w.common [25,25,25], df.Q 1, seTE 0.115 (three independent estimates).
- Expected: an error, or s1 counted once (seTE 0.141, as the call without the repeat).

M4. TE [.1,.9,.8,1.5,-.4,.6], seTE [.2,.25,.3,.2,.2,.3], A/B,A/C,B/C,A/B,B/C,A/C, studies s1,s1,s1,s2,s3,s4; `discomb(..., {inactive:"A"})`
- Output: df.Q.additive 4, tau2 0.3989, seComp.random[0] 0.421.
- Expected: 3, 0.4430, 0.4416, as netmeta() on the same data: with single components and the reference inactive the additive model is the same model.
- Cause: df = rows - rank (not sum(arms-1) - rank); the DL trace ignores the within-study correlation. The doc comment says "comparisons - rank(X)" and "two-arm studies", but multi-arm input is accepted without a warning.

M5. TE [.1,.9,.4,1.2,-.3,.5,.8,.2], seTE [.1,.2,.15,.3,.1,.25,.2,.12], groups a×4, b×4; o = {methodRandomCi:"HK", levelMa:.99}; refit passes o.
- Output: tauCommon false: lower.random.w[0] = -0.817 (HK, 99 %). tauCommon true: 0.126 (normal, 95 %).
- Expected: HK 99 % in both (passing o to metaSubgroup too gives -0.817).
- Cause: the random part is recomputed with metaCore({...options, fixedTau2}); the subgroup fit's methodRandomCi and levelMa are not carried.

M6. `q = metapropGlmm([1,5,30,2,18],[20,40,50,60,25]); metainf(q).TE; metacum(q,{pooled:"random"}).TE.at(-1)`
- Output: omit study 3: common -1.062, random -1.713; last cumulative step -1.247.
- Expected: metapropGlmm without study 3: -1.521, -1.856; all studies: -1.366 (q["TE.random"]).
- Cause: no refitInputs, so sequenceOf pools PLOGIT values by inverse variance. The doc says each step is pooled with the method of m.

M7. `p = metaprop([1,5,30,2,18],[20,40,50,60,25]); p["pval.random"]; metainf(p,{pooled:"random"}).pval`
- Output: NaN; [0.347, 0.313, 0.083, 0.401, 0.038].
- Expected: NaN in every step (no null effect, documented on statistic.common). Same code path for metamean and metarate (not run).
- Cause: sequenceOf calls metaCore without nullTE, so it defaults to 0.

M8. `f = rmaMv(y.map(x=>x*1e-12), v.map(x=>x*1e-24), {random:"~ 1 | d", data}); confintRmaMv(f)` with y [.1,.3,.2,-.1,0,.1,.5,.4], v [.02,.03,.02,.04,.02,.03,.05,.02], d [1,1,1,2,2,2,3,3]
- Output (divided by 1e-24): estimate 0.0309, ci.ub 0.0309. With estimate 0: ci.ub 0.
- Expected: ci.ub 0.740 (0.0589), as at scale 1 and 1e6.
- Cause: the bracket starts at est + 1e-6*max(1,est) (absolute) and the uniroot tolerance 1e-16*hi is far above the root.

M9. netmeta with TE [.1,.9,.3,.5,.2], seTE .2 each, A/B,A/B,A/C,A/C,B/C, with "A" renamed "A:x"; decompDesign
- Output: df [3,4,-1], design df [0,2,2].
- Expected: df [3,2,1] and [1,1,0], as with the name "A".
- Cause: the design key is split on ":" to recover the treatments.

M10. `vcalc([.1,.2],{cluster:[NaN,NaN],obs:[1,2],rho:.5}).V` gives covariance 0.0707 (null the same).
`robustRma(rma fit of 8, [1,1,2,2,null,null,3,3]).n` gives 4.
- Expected: an error for a missing cluster (rmaMv refuses NAs in its grouping variables); at least unrelated estimates must not be made dependent silently.

M11. `pairwise({treat:["A","B"],studlab:["1","1"],n:[10,10],event:[12,3]},{sm:"RD"}).TE` gives [0.9] (seTE NaN).
- Expected: an error, events cannot exceed n (metabin throws). No range check in pairwise.

M12. `cumulRmaMh(rmaMh({ai:Float64Array.of(4,6,3,62), bi:..., ci:..., di:...}))` (all four typed)
- Output: RangeError "Study labels not of same length as data". Plain arrays work.
- Cause: stepFits subsets only values for which Array.isArray is true. Typed arrays are outside the declared type.

## The three patterns swept elsewhere (not checked further)
- Unknown option string taken as another: pairwise sm (falls to RD), netrank smallValues, metabias method (falls to Peters), metainf/metacum pooled, metabin sm/method/methodIncr, metagen methodRandomCi, metainc/metacont/metarate/metaprop sm, rmaMv test, rmaGlmm test (read in code).
- Unequal lengths accepted: netconnection (studlab), pairwise (arm columns) (read in code).
- null read as 0: none seen in this folder.

## Coverage
Read: genq, metabin, ranktest, noncentralHypergeometric, studlab, vcalc, rmaMvProfile, rmaRobust, rmaMh, rmaGlmm, netmeta, metaextra, metagen, rmaMv (all but part of the geodesicKm body), metaother (code, comment lines stripped; interface docs skipped). Helpers in models/ (rma, escalc, buildDesign) not read.
Run: rmaMv, confintRmaMv, vcalc, netmeta, netrank, discomb, netcomb, decompDesign, pairwise, rmaGlmm, rmaMh, leave1outRmaMh, cumulRmaMh, metagen, metaSubgroup, metareg, metaprop, metapropGlmm, metainf, metacum, robustRma, heterogeneityIntervals.
Not run: netsplit, netleague, netmeasures, netconnection, netposet, rmaPeto, profileRmaMv, predictRmaMv, metabin, metacont, metainc, metacor, metamean, metarate, metabias, trimfill, baujat, ranktest, genq functions; rmaMv's spatial, GEN, UN and CAR structures.

Confirmed: high 5 (M1, M2, M4, M5, M6), medium 6 (M3, M7, M8, M9, M10, M11), low 1 (M12).
