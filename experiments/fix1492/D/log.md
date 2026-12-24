# Block D (meta-analysis), in order of time

1. Read the six reports. Items that overlap were merged: again/meta M1=stage2 M7, M2=M5, M3=M2+M3, M4=M4, M5=M6, S2=M10.
2. R experiment 01-r.R (meta 8.5-0, metafor 5.2-1, netmeta 3.7-0): netmeta refuses incomplete and repeated multi-arm
   sets; discomb equals netmeta; confint of EE/FE is an error; metareg uses level.ma; metainf/metacum of the GLMM refit
   the GLMM (one study: its own logit); vcalc and robust refuse missing clusters; rma errors on non-convergence; escalc
   refuses negative cells and recodes Inf of SMD/ZCOR; regtest refuses a dropped predictor.
3. First test run: confintRmaMv used a field that does not exist (fit.vi); fixed with rmaMvModel.
4. The new non-convergence error fired inside metagen on effects near 1e15 (threshold below the noise of the score).
   metagen's and metaSubgroup's own fits now keep the last iterate (LAST_ITERATE).
5. MetaResult gained levelPredict, levelHetstat, nullTE (how the fit records its settings); rmaGlmm gained slab.

6. Full related run: Cnet's known difference D1346 went stale with the first version of the netmeta check; the check
   now runs on the comparisons as given. metaCore's own rma fit for the Q-profile interval gave the new convergence
   error on two fuzz135 cases: it keeps the last iterate too. docs/r-functions.md regenerated.
7. test/fuzzCoverage fails: the factor groups of escalc, metainf, metacum, trimfill, pairwise, profileRmaMv, confintRmaMv
   moved (loess and loessSmooth fail already at the base commit). Not rewritten: briefs/ is outside this block.

## Items
- again M1 / stage2 M7 (null effect in refits): fixed
- again M2 / stage2 M5 (metaSubgroup tauCommon): fixed
- again M3 / stage2 M2, M3 (netmeta multi-arm sets): fixed for sets incomplete or repeated as given (error); the case of a contrast given as NaN / seTE 0 is OPEN: D1346 and test/fuzz1351-tests-Cnet expect it to be left out
- again M4 / stage2 M4 (discomb multi-arm): fixed
- again M5 / stage2 M6 (GLMM refits): fixed; metareg and trimfill of a GLMM stay inverse variance (open)
- again M6, M7, M10 and the swept patterns (unknown values): fixed (RangeError)
- again M8 (seTE Inf in netmeta/discomb): fixed (error)
- again M9, stage2 M12 (cumul/leave1out of rmaMh/rmaPeto): fixed
- again M11 (trimfill methodTauCi): fixed
- again S1 / stage2 S1 (metareg levelMa): fixed (R confirms)
- again S2 / stage2 M10 (missing cluster labels): fixed (error)
- stage2 M1 (rmaGlmm CM.EL optimum): fixed by further starts
- stage2 M8 (confintRmaMv tiny scale): fixed
- stage2 M9 (decompDesign ':'): fixed
- stage2 M11 (pairwise events > n): fixed (error; R gives NA)
- stage2 S2 (predictRmaMv with robust uses ddf[0]): open (suspected; metafor's rule for CR2 predictions not checked)
- models M1 (confintRma EE/FE): fixed; M2 (negative cells): fixed; M3 (maxiter): fixed; M4 (predictRma se): fixed;
  M5 (regtest dropped predictor): fixed; M6 (drop00 doc): fixed (documentation); M7 (SMD/ZCOR Inf): fixed;
  M8 (typed-array mods): fixed; M9 (lm*/glm* on the other fit): fixed
- models S1 (estimable tolerance with a large aliased constant): open (suspected, not examined)
- internal-plot P4 (forestPlotData labels): fixed; P10 (dataUsage seTE 0): fixed
- format F7: fixed

## Open, seen while working
- rma's result does not keep `control`: the refits of regtest and baujatPlotData use the default iteration.
- emmeans on an emmprep fit reads the same covariance as predictRma did (a large common value of a moderator), not run.
- metaSubgroup takes no metapropGlmm refit (its Q is a pair; it threw before and still does).
- again M3 / stage2 M3, the open part (coordinator, 12-23): a contrast of a multi-arm study given as NaN or with seTE 0 is an error unless every pair of the remaining arms stays (it was left out and its variance counted as 0: wrong weights). R fails there too, so D1346 is no longer a difference: remove the entry from differences/. netmeta, discomb, and what is built on them.
