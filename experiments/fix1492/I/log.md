# Block I log

1. Typed arrays (F2-F5, F11): fixed. typed-arrays.mjs (every fixture call of rstats-ui, one numeric array or matrix typed
   at a time; results of the library given back are not edited): first 171 functions differed, most from fit objects
   edited by the program; after skipping those 45; now 2 (merge, pivotWider: a Float64Array column stays one and its
   missing values are NaN, documented in dataFrames.ts: not a fault). Fixed at the shared places: naNumbers
   (internal/missing.ts) makes typed arrays and rows plain; the generator gives the vectorised arguments naVectorized
   (typed stays Float64Array); internal/typed.ts for labels, data frames and {rows, cols, values}. A second program over
   all exports with simple signatures found typed group labels in TukeyHSD, onewayTest, qccGroups: fixed.
   Functions not reached by either program (argument shapes not in the fixtures or the table) remain unchecked.
   merge/pivotWider cases left as they are.
2. dunnettTest (F1): fixed. R: dunnett.R. Other many-to-one tests (kwManyOneDunnTest, manyOneUTest, manyOneNormalP,
   kwManyOneConoverTest, frdManyOneNemenyiTest, glhtDunnett) already use the two-sided probability; williams/shirley
   have tables, not this construction. Expectations changed (item 2 only): test/fixtures/mcompPMCMR.json, the reference
   p-values of the two-sided dunnettTest cases 11, 25, 39, 53 (dunnett-ref.R: the same integral as oracle/mcomp.R with
   "two.sided"), oracle/mcomp.R accordingly; test/fuzz1351-tests-htestAmc.shared.ts, a KNOWN entry (statistics equal,
   R's p = 2 x one-sided within 1e-3, ours not above). The TSDoc example of dunnettTest and its spec were updated (0.02602, 0.001109).
   test/degenerate134c-htest2 (mc.dunnett.one_const listed), demo/examples (many-one) updated; test/fuzz1351-na-group:
   see below.
3. F7: fixed (counts.mjs). Fractions that R truncates and the code says so (forecast functions, tsCV, nsim, r* n,
   sample size, ppoints, r2dtable) kept; strings there are still accepted. kalmanForecast(0) stays empty.
4. F8: fixed, and the same fault in tTest/wilcoxTest/varTest/ansariTest/moodTest/ksTest/pairwiseTTest/jonckheereTest/
   friedmanTest/quadeTest. An extra positional argument (f(a, b, c)) says "unknown option '0'": the generated
   checkOptions lines, another block's.
5. F9: fixed (error only) in labelledGroups.
6. F10: fixed.
7. F12: OPEN (contradicts existing tests). power-roots.mjs: put back and compared with the value the power was computed
   from, R's tolerance eps^0.25 leaves sigLevel up to 110 times wrong (1.1e-4 for 1e-6), delta, d, h, f, f2, betweenVar
   up to 1.6e-3, n up to 4e-6 (relative). A refinement after R's root gave at most 8.6e-11 everywhere
   (power-full-refine.patch) but 13+ test files' comparisons with R at 1e-8 fail; the smallest version (sigLevel only,
   roots below 2e-4, power-small-level.patch) still contradicts the recorded R values of
   fuzz1351-tests-Bpower/Bpwr (about 80 cases). Both reverted. To decide: apply a patch and record these as known
   differences (R's values are wrong), or keep R's roots.

Run at the end: a light run of the whole suite (RSTATS_TESTS=light) after the first commit: 15 failures in 8 files.
Fixed: docExamples (dunnettTest example and spec updated); demo many-one (examples.R/json now take glht's p for the
dunnettTest columns, r-results.json items 3 and 4 = the glht values R had computed in the same entry); degenerate134c
mc.dunnett.one_const listed as known (item 2); unverified ksTest message (kept the old phrase); predictAr(fit, 0) stays
empty (existing test); unknownOptions (generated order in cusum, ewma). naNormalizeScript looked for the old text of a
generated line (naNumbers(naNumber(x)), now naVectorized(x)): the searched text updated in the test. specLocales fails
the same way at the base commit abc1aa87e (stale help of other changes): not this block's.
An unintended full run (not light) was started by mistake before the records and stopped.

End: experiments/dup1491/bits2.mjs (reg surv clm calls other, 7686 calls of the two fixture files) gives the same
output, bit for bit, as the state before the block (no fixture call reaches a changed result).
