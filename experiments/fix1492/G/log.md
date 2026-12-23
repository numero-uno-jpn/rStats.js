# Block G: the checking of arguments

In order of time.

Part 1. scripts/option-keys.mjs now records the primitive types of every parameter (prims) and writes, before each
checkOptions, a line calling notOptions for the types no signature takes. Positions that take one: tabulate 1 number,
resolveText 0 string, outer 2 string, negativeBinomial 1, pAdjust 1, glmResiduals 1, cohenES 1, roc 0 string,
binomTest/propTest 1 number, the pilot forms of ssizeCT/powerCT/ssizeEpi/powerEpi/numDEpi. Rest parameters are not
checked (optionalArgs names them).
- First try: the callback number was only let through; IQR, densityPlotData, naive, pairs ... passed it on to the
  function they call, whose next argument is not an array: map would have broken. notOptions now returns {} then.
- lmer's checkLmerOptions threw before the generated line with a message without the name: primitives left to notOptions.
- map.mjs (every export as callback of map, 6 kinds of elements, before and after): 1091 worked before, 3 changed:
  RNGkind, kernelValue, splineOrder mapped over numbers (they returned the current kind, NaN, 4): wrong calls, kept.
- Time, 1e6 calls, best of 7, two runs, ms: pnorm(x) before 81.5/82.9, after 70.8/76.1; pnorm(x,{mean}) before
  108.9/113.2, after 110.7/108.0; dnorm(x) before 96.2/83.6, after 98.7/94.7 (noise of a shared machine).

Part 2. strings.mjs: 642 (function, position, key) with literal strings; 96 silent with the fixtures' calls, 127
without a call; own calls written. checkOptionChoice generated for the table CHOICES of option-keys.mjs. The partial
matching of each silent key was probed (a shortest prefix against the full value). Left: the spline object's kind
(data, not an option); the other "silent" lines of the script are calls where the position is data or unused.
Positional string arguments (not options) were not swept.

Part 3. lengths.mjs (407 shortened calls, 40 still returned), then the per-observation options and lengths-hand.mjs.
Not faults: cut(x, breaks), two independent samples (cohensD, hedgesG, tost), groups of unequal size (kruskal, fligner,
onewayTest), columns that the formula does not use (lm, xtabs, simSlopes, johnsonNeyman, mediate), lmer's subset of
indices. Fixed: loessSmooth, genqInterval, btm, loess, survfit, blockData (pageTest), drop1/add1/step.

Part 4. nulls.mjs: 242 of 321 vectors differed, all but 7 by "". naNumbers reads "" as NaN in an array of numbers;
hand fixes for frames and readers of their own. naNumbers lines of nlminb were missing at the base commit (the
generator wrote them now). Left (4): merge's key, pivotWider's values, the response of roc and rocTest: labels, where ""
is a value or an error.

Part 5. generators.mjs: 26 r* generators with an object or a string for a parameter: all refuse. No change.

After the parts. The 470 test files with toThrow: 10 failures in 8019+. Nine were the new checks coming before a
function's own refusal, with another message: rocTest, regtest, survreg and rcond refuse those strings themselves (the
"silent" lines were calls where the position is data) and left CHOICES; rcond's and kappa's uplo is ignored, as R, unless
the matrix is triangular (kappa took any other value as "L" there: now refused in kappa); rmaMv's dist is checked in
rmaMv with its own message; lmer keeps "options must be an object"; tTest, wilcoxTest and binomTest keep their own
message for a string as the second argument; resolveText's second argument is a locale. The tenth was the same
(tTest's message). No existing test was changed.
Then: 470 test files with toThrow 8029 of 8029 passed; fix1492-* and issue250 1091 of 1091; fixtures' calls
(7686 lines, reg surv clm calls other) the same bits; typecheck and spec:validate pass. Time again after all parts, ms,
before/after, two runs: pnorm(x) 69.3/69.5 and 70.5/68.1; pnorm(x,{mean}) 93.2/91.6 and 91.1/93.8; dnorm(x) 80.7/81.0
and 79.4/80.4.
