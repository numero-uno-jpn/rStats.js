# Review of lib/src/meta/ (independent reading)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| M1 | metaextra.ts:434,439,604 | metainf / metacum / trimfill of metaprop, metarate, metamean test against 0 on the transformed scale (null effect dropped) | confirmed | high |
| M2 | metaextra.ts:164 | metaSubgroup with tauCommon replaces the random intervals by classic 95% ones (HK and levelMa of the refit lost) | confirmed | high |
| M3 | netmeta.ts:166-180 (contrastWeights), 172 | multi-arm study with an incomplete or duplicated set of contrasts: no error, wrong weights and SEs | confirmed | high |
| M4 | netmeta.ts:788-793 | discomb / netcomb with a multi-arm study: wrong df.Q.additive, tau2 and random effects | confirmed | high |
| M5 | metaextra.ts:439 | metainf / metacum of a metapropGlmm fit pool by inverse variance, not by the GLMM | confirmed | high |
| M6 | metabin.ts:78, metaother.ts:126 (and 196, 250, 280, 316, 351) | unknown sm / method values silently give another measure, labelled as asked | confirmed | medium |
| M7 | metagen.ts:261-311 | methodRandomCi "hk", methodTauCi "qp", levelMa 95 accepted silently | confirmed | medium |
| M8 | netmeta.ts:286 | seTE = Infinity accepted; a treatment tied only by it gets an estimate with a small SE | confirmed | medium |
| M9 | rmaMh.ts:483, 540 | cumulRmaMh / leave1outRmaMh of a Peto fit throw when one step has no events | confirmed | medium |
| M10 | netmeta.ts:404 | netrank: any smallValues other than "desirable" means "undesirable" | confirmed | medium |
| M11 | metaextra.ts:604 | trimfill's refit does not keep the fit's methodTauCi (BJ becomes QP) | confirmed | low |
| S1 | metaextra.ts:345 | metareg ignores the fit's levelMa (always 95%) | suspected | low |
| S2 | rmaRobust.ts:161 | NaN / null clusters are merged into one cluster named "NaN" / "null" | suspected | medium |

M1. `m = metaprop([10,20,30,25],[50,60,70,80])`: m["pval.random"], m["pval.common"] = NaN, NaN (documented: no test by default).
`metainf(m,{pooled:"random"}).pval` = [0.00031, 0.0100, 8.8e-8, 0.0155]; `metacum(m).pval` = [8.8e-5, ...]; `trimfill(m).meta["pval.random"]` = 0.0158.
metarate: fit NaN, metainf p 2e-11. `metamean([10,20,30],[5,6,7],[1,2,3],{nullEffect:6})`: fit pval.common 0.119, metainf p ~1e-76.
Expected: NaN (or the test against the fit's null), as the fit. Cause: nullTE is not stored in the result; sequenceOf and trimfill call metaCore, whose nullTE defaults to 0 (p = 0.5 for PLOGIT, rate 1 for IRLN).

M2. y=[.1,.5,-.2,.8,.3,.9], se=[.1,.2,.15,.25,.1,.3]; refit = metagen of the rows with {methodRandomCi:"HK", levelMa:.99}; groups [1,1,1,2,2,2].
tauCommon false: lower.random.w = [-1.817,-1.330]. tauCommon true: [-0.254, 0.190], seTE.random.w [0.188, 0.207].
Expected at the common tau2 0.083276 with HK, 99%: lower [-1.817,-1.330], se [0.1946, 0.1940] (computed by hand formula).
Cause: metaCore(..., {...options, fixedTau2}) takes methodRandomCi/levelMa from metaSubgroup's options, not from the fit f; lower/upper/se are then overwritten.

M3. `netmeta([.5,.9],[.3,.3],["A","A"],["B","C"],["m","m"])` (3-arm study, B:C not given): seTE.common A-B = 0.424, C = 0.424; no warning.
Expected: an error (incomplete comparisons), or at least SE 0.3: the direct contrast alone has SE 0.3. Same with the third contrast given as TE NaN (D1346 says it is left out "as for a two-arm study", but it is not: the weights become 5.56 instead of 1/0.09).
`netmeta([.5,.5],[.3,.3],["A","A"],["B","B"],["m","m"])`: SE 0.212 = 0.3/sqrt(2), one study counted twice.
Cause: contrastWeights fills V[a][b] only for the pairs present; a missing pair stays variance 0; no check of k(k-1)/2 rows.

M4. TE=[.5,1.9,1.4,-.3,1.7], se=[.3,.3,.3,.2,.25], treat1=[A,A,B,A,B], treat2=[B,C,C,B,C], studlab=[m,m,m,s1,s2].
netmeta: tau2 .10019, Q 4.927, df 2, random A-effect of B -0.0308 (SE 0.2751).
discomb(..., {inactive:"A"}) (no "+" components, so the same model): tau2 .05989, Q 4.927, df 3, -0.0127 (SE 0.2374).
Expected: equal to netmeta. Cause: df = m - rank (contrasts, not sum(arms-1) - rank) and the trace formula is the two-arm one.

M5. ev=[1,5,20,3,9], n=[30,40,50,60,45]: `metainf(metapropGlmm(ev,n),{pooled:"random"}).TE[0]` = -1.5630; `metapropGlmm` without study 1 gives TE.random -1.6345.
Expected: -1.6345 (the doc of metainf: "Each step is pooled with the method of m"). Cause: metapropGlmm sets no refitInputs, so metaCore pools the PLOGIT values (methodTau "ML").

M6. `metabin([10,12,8],[50,60,40],[5,9,7],[50,55,45],{sm:"or"})`: sm "or", TE.common .0599 = the risk difference. `{method:"mh"}` pools by inverse variance.
`metacont(..., means [1,2,3] vs 0, sd 1, {sm:"md"})` returns SMD values [0.987,1.977,2.956] instead of [1,2,3].
Expected: RangeError. Cause: if / else-if chains whose last branch catches everything.

M7. `metagen(y,se,{methodRandomCi:"hk"})` gives the classic interval (lower 0.0310); `{methodTau:"DL",methodTauCi:"qp"}` uses the BJ branch (upper.tau2 .748);
`{levelMa:95}` returns all pooled limits NaN (metapropGlmm and netmeta raise an error for the same). Cause: values never checked.

M8. `netmeta([.5,.9],[.2,Infinity],["A","A"],["B","C"],["1","2"])`: TE.random C-A = -0.25, SE 0.1, no warning (the data say 0.9 with no information).
Expected: error ("seTE positive" and finite) or the comparison left out. Cause: only seTE > 0 is tested; weight 0 passes the connectivity check, pinvSym gives the minimum-norm value.

M9. o={ai:[0,6,3],bi:[20,300,228],ci:[0,29,11],di:[20,274,209]}: `cumulRmaMh(rmaPeto(o))` throws "One of the two outcomes never occurred..."
(rmaMh gives [NaN,-1.67,-1.58]; with order [3,1,2] Peto works). Expected: NaN for that step. leave1outRmaMh of a two-study such fit throws too. Cause: stepFits does not catch a step's error.

M10. `netrank(fit,{smallValues:"Desirable"})` equals "undesirable": {A:.996,...} instead of {A:.0038,...}. Expected: an error.

M11. `metagen(y5,se5,{methodTauCi:"BJ"})` then trimfill: meta.methodTauCi = "QP". The fit stores methodTauCi but metaextra.ts:604 does not pass it.

S1. `metareg(metagen(y,se,{levelMa:.99}), y.map(()=>[]))`: level 95, ci.lb .031; the fit's own random interval starts at -.068. The doc of levelMa lists metainf, metacum, trimfill only.
S2. `robustRma(rma(six values), [1,1,2,2,NaN,NaN]).n` = 3; a missing cluster would be expected to be an error or a dropped row.

## Coverage
Read in full (bodies): all 15 files of src/meta (a few import/option-key headers of up to 30 lines skimmed or skipped).
Run: metagen, metabin, metacont, metainc, metacor, metamean, metarate, metaprop, metapropGlmm, heterogeneityIntervals, metaSubgroup, metabias (all 5), metareg, metainf, metacum, trimfill, baujat, netmeta, netrank, netsplit, netconnection, decompDesign, netmeasures, pairwise, discomb, netcomb, netleague, netposet, pWeightedChisq, genqInterval, ranktest, rmaMh, rmaPeto, leave1outRmaMh, cumulRmaMh, rmaGlmm (OR 4 models x 2 methods, PLO, IRLN), rmaMv (nested ids, 7 factor structs, 5 spatial, R matrix, NA rows), profileRmaMv, confintRmaMv, predictRmaMv, robustRma (CR1), vcalc.
Checked against independent calculations and agreeing: netmeta (two-arm) and its Q/tau2/decomposition, MH/Peto estimates, rmaMv REML likelihood, CR1, profile cuts, CM.EL equal effects, metabias, baujat, HK, DL.
Not covered: clubSandwich CR2/HTZ, rmaMv CAR/GEN/gcd/UN with two terms/cvvc, rmaGlmm RR/RD/PLN/PR/IRR, vcalc time2 and rvars, netsplit on multi-arm networks. An rmaGlmm UM.RS EE fit of my 5 tables stopped with "glmer ... did not converge" (loud, not reported).

Confirmed: high 5, medium 5, low 1.
