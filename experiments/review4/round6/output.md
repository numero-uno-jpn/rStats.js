# output, causal, clmConfint, power: round 6 (written by main from the reviewer's message; scripts in output/)
- F1 high, effectOf.ts:76,183,276: a log() or sqrt() covariate on a column that the mediator reads: wrong direct and total effect. `I(M/P) ~ X + I(C - X) + log(P)`, `Y ~ X + I(M/P) + I(C - X) + log(P)`, mediationMonteCarlo: c 0.986 for 0.599 (mid, and a data column). An X:W interaction is accepted. (c8, c10, c1p)
- F2 high: mediator or predictor `log(ldl/hdl)`: TypeError "Cannot read properties of undefined" in sobelTest, mediationMonteCarlo, moderatedMediation, simSlopes; old right. (verify)
- F3 high: `factor(X)` as the treatment, or factor(K) in the outcome model: "has new level 1e-05"; old and mid right. (c14)
- F4 medium: `simSlopes("Y ~ log(inc) * W + log(inc):C")` refused. (c12)
- F5 medium: `I(pre - M)` beside `pre*C` refused, `I(M - pre)` answered; the reverse for `G*M`. The right value is the coefficient. (c7)
- F6 medium: `I(M - X) ~ X`, `Y ~ X + I(M - X) + I(C - M)` refused; right 0.656532 = the coefficient = old = data column. The same with `I(M + pre)`: 0.724812; `I(M - pre) ~ X + pre` with `I(C - M)`: 0.418884. (c7)
- F7 low: a mediator that cannot change alone is refused beside M but not beside I(M^3), I(M^2), exp(M).
  Common cause of F1, F2, F4: data columns are shifted; log of a negative number is NaN, fitColumns drops the row, the matrices are misaligned.
- F8 medium, rare, clm.ts:2059-2090: clmConfint with scale: -Infinity "does not reach the lower limit" where the profile jumps over the level at 0 and rises to 7432; right: 0 with "jumps" (mid). (k9, clm57.json)
- F9 low, clm.ts:2067,2087: NaN where the limit is known: a jump at 0 (k7, seed 21 case 126); a scale coefficient whose profile levels off at 0.97 (-Infinity is right; k5, seed 3 case 37).
- F10 medium, older: clmConfint with a nominal part and an empty category in one group: NaN for all coefficients without a warning, although the slopes have ordinary limits. (k4.mjs 9 40 24 nominal)
- F11 low: null as options: pAdjust.ts:82, lmer.ts:572 (and glmer) still stop.
- F12 low: messages show `offset(offset(C) + offset(...))`.
- F13 note, clm.ts:1903: time with scale: n = 2000 4.1 s (old, mid 0.5 s); n = 200-300 0.25-0.5 s (0.05-0.1 s).
Without a fault: plain data columns (900 calls with old's bits, 2200 random models), powerPropTest (6000 calls), ksTest, clmConfint limits (1300 fits), the options check, Set and Map callbacks.
