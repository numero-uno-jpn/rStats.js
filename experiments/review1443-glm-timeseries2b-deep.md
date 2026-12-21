# Review 1.44.3 (GLM-5.3 Flash): timeseries2b

time series, 2 of 2, split for 1.44.4 (b: spectrum, stl, scale, statsTs). Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/timeseries2b-deep.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/timeseries/stl.ts:351 | supsmu's weighted/periodic branch (supsmuGeneral) runs the running-lines smoother on the raw x, missing the shift-reference/power-of-two normalisation that the unweighted branch (supsmuSorted) applies, so the slope test threshold (1e-3*range)^2 overflows and adding weights of 1 changes the fit completely. | medium | confirmed |
| H1 | src/timeseries/spectrum.ts:379 | cpgram decides which periodogram ordinates to keep by the parity of the number of frequencies (npts = floor(n/2)+1, dropping the last when npts is even) instead of dropping only the Nyquist ordinate (n even), so for n ≡ 3 (mod 4) a valid harmonic is dropped and for n ≡ 0 (mod 4) the Nyquist is kept. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
supsmu's weighted/periodic branch (supsmuGeneral) runs the running-lines smoother on the raw x, missing the shift-reference/power-of-two normalisation that the unweighted branch (supsmuSorted) applies, so the slope test threshold (1e-3*range)^2 overflows and adding weights of 1 changes the fit completely.

Expected: supsmu(x, y, {wt: [1,1,...]}) must return the same smoothed values as supsmu(x, y): unit weights do not change the estimator. The unweighted path first subtracts a reference value and divides x by a power of two exactly so that the span's slope threshold (1e-3*range)^2 and the window sums stay in range at extreme x (the comment at supsmuSorted says exactly this); supsmuGeneral, taken when the wt option is given (or x is periodic), skips that normalisation. For large-magnitude x both tiny and sxx overflow to Infinity, the slope test is false in every window, and every fitted value degenerates to the window mean of y instead of the running-line fit.

```js
const x = [1e300, 1e300 + 1e297, 1e300 + 2e297, 1e300 + 3e297];
const y = [1, 2, 3, 4];
const a = T.supsmu(x, y, { span: 0.5 });            // unweighted path: x scaled, proper line fit
const b = T.supsmu(x, y, { span: 0.5, wt: [1, 1, 1, 1] }); // same data, unit weights
return { a: a.y, b: b.y }; // a.y = [1, 2, 3, 4]; b.y = [2.5, 2.5, 2.5, 2.5]
```
Output:
```
{"a":[1.0000000000000149,1.9999999999999554,3.0000000000000444,3.999999999999985],"b":[2.5,2.5,2.5,2.5]}
```
Verdict: Output shows a.y ≈ [1,2,3,4] (proper running-line fit) but with unit weights b.y = [2.5,2.5,2.5,2.5] (window mean), so unit weights change the fit completely.

### H1
cpgram decides which periodogram ordinates to keep by the parity of the number of frequencies (npts = floor(n/2)+1, dropping the last when npts is even) instead of dropping only the Nyquist ordinate (n even), so for n ≡ 3 (mod 4) a valid harmonic is dropped and for n ≡ 0 (mod 4) the Nyquist is kept.

Expected: For odd n there is no Nyquist ordinate, so all (n-1)/2 harmonics must be kept — the library itself keeps them for n=5 (freq 0.4 = 2/5) but drops 3/7 for n=7; and two even lengths must be treated alike, yet n=8 keeps the Nyquist (freq 0.5) while n=10 drops it. The rule that matches the odd-n behaviour and treats even n uniformly is: drop the last ordinate only when n is even (it is the Nyquist). With the current rule the returned cum curve and crit (m = npts-1) are silently wrong for half of all lengths.

```js
const a = T.cpgram([1, 3, 2, 5, 4]);
const b = T.cpgram([1, 3, 2, 5, 4, 6, 5]);
const c = T.cpgram([1, 3, 2, 5, 4, 6, 5, 8]);
const d = T.cpgram([1, 3, 2, 5, 4, 6, 5, 8, 7, 9]);
return {
  n5_freq: a.freq,   // [0, 0.2, 0.4]          — odd n: last harmonic kept
  n7_freq: b.freq,   // [0, 0.142857, 0.285714] — odd n: harmonic 3/7 wrongly dropped
  n8_freq: c.freq,   // ends at 0.5             — even n: Nyquist kept
  n10_freq: d.freq,  // ends at 0.4             — even n: Nyquist dropped
  n7_crit: b.crit,
  n8_crit: c.crit,
};
```
Output:
```
{"n5_freq":[0,0.2,0.4],"n7_freq":[0,0.14285714285714285,0.2857142857142857],"n8_freq":[0,0.125,0.25,0.375,0.5],"n10_freq":[0,0.1,0.2,0.3,0.4],"n7_crit":0.8424342136759024,"n8_crit":0.624367816091954}
```
Verdict: Output shows n=5 keeps harmonic 0.4 while n=7 drops 3/7 (freqs stop at 0.2857), and even n is inconsistent: n=8 keeps the Nyquist 0.5 while n=10 drops it — exactly the wrong parity rule described.

Confirmed by the model: 2 of 2
