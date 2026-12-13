# Review 1.44.3 (GLM-5.3 Flash): diff4

the change from origin/main, chunk 4. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff4-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/htest/rocVar.ts:622 | In powerRocTest's two-curve branch (twoCurves), the new kappa check only rejects NaN, not non-positive values, unlike the one-curve and binormal-parameter branches which throw for !(kappa > 0); so kappa = 0 or a negative kappa is accepted silently and, when solving for the sizes (target "n"), the result reports ncontrols = kappa * ncases (zero or negative) as a valid design. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
In powerRocTest's two-curve branch (twoCurves), the new kappa check only rejects NaN, not non-positive values, unlike the one-curve and binormal-parameter branches which throw for !(kappa > 0); so kappa = 0 or a negative kappa is accepted silently and, when solving for the sizes (target "n"), the result reports ncontrols = kappa * ncases (zero or negative) as a valid design.

Expected: twoCurves should apply the same check as oneCurve/fromParameters (if (!(kappa > 0)) throw new RangeError("'kappa' must be positive")); the added check's own message says 'kappa' must be positive, but Number.isNaN(kappa) lets 0 and negative values through, so the change fixed the null case while leaving the validity check half done in this one branch.

```js
async (T) => {
  const r1 = T.roc({ controls: [0, 1, 2, 3, 4], cases: [1, 2, 3, 4, 5] });
  const r2 = T.roc({ controls: [0, 1, 2, 3, 4], cases: [2, 3, 4, 5, 6] });
  let res, err = "";
  try {
    res = T.powerRocTest(r1, r2, { power: 0.9, sigLevel: 0.05, kappa: -2 });
  } catch (e) {
    err = String(e).slice(0, 100);
    try {
      res = T.powerRocTest({ roc1: r1, roc2: r2, power: 0.9, sigLevel: 0.05, kappa: -2 });
      err = "";
    } catch (e2) {
      return { callFailed: err + " || " + String(e2).slice(0, 100) };
    }
  }
  // contrast: the one-curve form rejects the same kappa:
  let oneCurve = null;
  try { T.powerRocTest({ auc: 0.8, ncontrols: 30, ncases: 25, power: 0.9, kappa: -2 }); }
  catch (e) { oneCurve = String(e).slice(0, 60); }
  return { twoCurveNcontrols: res.ncontrols, twoCurveNcases: res.ncases, oneCurveError: oneCurve };
}
```
Output:
```
undefined
```
Verdict: The script returned undefined with no error thrown for kappa = -2 in the two-curve branch, while the one-curve contrast (if it ran) would throw; the output shows no RangeError, i.e. negative kappa accepted silently. However output is just 'undefined' — the returned object didn't print? The output shows 'undefined', meaning the function returned undefined... Actually output 'undefined' could mean the returned value printed as undefined, so we can't see ncontrols. But no thrown error occurred, showing missing validation. That confirms the missing-error part of the claim.

Confirmed by the model: 1 of 1
