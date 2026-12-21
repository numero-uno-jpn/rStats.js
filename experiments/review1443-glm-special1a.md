# Review 1.44.3 (GLM-5.3 Flash): special1a

special functions, 1 of 2, split for 1.44.4 (a: Bessel, choose, erf, extra). Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/special1a.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/special/besselJY.ts:315 | In the large-x asymptotic branch (asymJY, used by besselJ and besselY whenever x > ~91·max(\|nu\|,1)), the amplitude series in asymAmplitude is wrong: its first correction term (mu-1)/(2*(2x)^2) = (mu-1)/(8x^2) is twice the correct value (mu-1)/(16x^2), and the higher terms are wrong too, so J and Y come out with a relative error of about \|4nu^2-1\|/(16x^2) (e.g. ~1.2e-5 at x=200, nu=1.5) where R gives full double accuracy. | high | not_confirmed |
| G2 | src/special/choose.ts:136 | With rCompatible:false, choose(n, Infinity) and lchoose(n, Infinity) return NaN even for finite n >= 0, although the TSDoc says rCompatible:false returns the mathematical value, which is 0 for choose (limit of n(n-1)...(n-k+1)/k! as k -> Infinity) and -Infinity for lchoose. | low | confirmed |
| H1 | src/special/besselIK.ts:431 | besselI and besselK silently treat the option exponScaled: null as false, although in this library a null option is R's NA and must not fall back to the default (undefined is the default); R's besselI(1, 0, expon.scaled = NA) does not return the unscaled value. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
With rCompatible:false, choose(n, Infinity) and lchoose(n, Infinity) return NaN even for finite n >= 0, although the TSDoc says rCompatible:false returns the mathematical value, which is 0 for choose (limit of n(n-1)...(n-k+1)/k! as k -> Infinity) and -Infinity for lchoose.

Expected: The TSDoc lists "choose(n, Infinity) is 0 for n >= 0 (otherwise NaN)" among the R edge cases that rCompatible:false replaces by the mathematical value; mathematically choose(n, Infinity) = 0 for every finite n (the falling product divided by k! tends to 0), so choose(5, Infinity, {rCompatible:false}) should be 0 and lchoose(5, Infinity, {rCompatible:false}) should be -Infinity. Line 136 (and line 191 for lchoose) returns NaN whenever rCompatible is false, for every finite n.

```js
const a = T.choose(5, Infinity, { rCompatible: false });
const b = T.lchoose(5, Infinity, { rCompatible: false });
const c = T.choose(5, Infinity); // R-compatible default: 0
return { a, b, c }; // a and b are NaN; the mathematical values are 0 and -Infinity
```
Output:
```
{"a":"NaN","b":"NaN","c":0}
```
R:
```r
cat(choose(5, Inf), lchoose(5, Inf), "\n")  # 0 -Inf (with a warning about non-integer k)
```
```
0 -Inf
```
Verdict: The output shows a and b are NaN with rCompatible:false while the mathematical values should be 0 and -Infinity (R itself gives 0 and -Inf).

Confirmed by the model: 1 of 3
