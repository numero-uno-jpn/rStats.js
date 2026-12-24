# loess (round 7): review

| id | file:line | what | state | severity | new / incomplete / older |
|---|---|---|---|---|---|
| F1 | loess.ts deltas() 625, s in loess() 918 | Saturated fits (enp = n): s, SE, df and the anova p are finite random numbers from rounding (oneDelta 1e-27), no warning. Reached with the DEFAULT options by 2 predictors and n <= 10; also one predictor with surface "direct" or unequal weights | confirmed | medium | new; old Infinity; mid Infinity, except one predictor with weights (already finite in mid) |
| F2 | loess.ts vertexFit() 517 | Default options, one predictor with a repeated value: the slope at a vertex with two distinct neighbouring values is now twice 1.49.1's; values at observations move by up to 2 sd, in either direction, without a warning and against the claim "Elsewhere the values are 1.49.1's" | confirmed | medium | new against old; mid right (local fit) |
| F3 | loess() fitAll twice, deltas O(n^3) | n = 3000, lognormal(2), symmetric: 35.2 s against 2.8 s (12.7 times); gaussian 15.4 against 1.7 s (9.2 times) | confirmed | low | new |
| F4 | judge() 600: ops empty -> "unstable" | Symmetric family with a small span: the warning names near-ties or wide gaps for integers 0..9; the cause is robustness weights of 0 | confirmed | low | new |
| F5 | interpolantDeltas() 663 | x near 1e160: s and SE NaN; x near 1e-170: s slightly off, while enp is right (squares of slopes and cell widths leave the range); D1222 says exact there | confirmed | low | incomplete (mid the same, old worse) |

All numbers are of `ev.mjs`, `s.mjs`, `x.mjs`, `y.mjs`, `t3.mjs`, `v.mjs` in this folder.

## F1
```js
X=[[1,3],[2,8],[3,1],[4,6],[5,9],[6,2],[7,7],[8,4],[9,10],[10,5]]; Y=[12,15,11,14,19,13,16,12,20,17]
r=loess(X,Y); predictLoess(r,[[5,5]],{se:true}); anovaLoess(loess(X,Y,{degree:1}),r)
```
old, mid: s Infinity, oneDelta 0, SE Infinity, df 0, p NaN. new: s 11.683, oneDelta 1.6e-27, SE 13.14, df 1.0003, F 0.021, p 0.997; warnings none.
Right: max|residual| is 5e-13 and enp = 10 = n: L = I, no residual degrees of freedom, so s = 0/0 is not defined and no finite s, SE or p exists. The value is rounding over rounding.
30 of 30 random sets of n = 8 and n = 10 with two uniform predictors and default options do this; 0 of 30 for n = 11 to 14. In a random search over 1048 fits with 2 to 4 predictors, 97 differ from mid, all in this way; nothing else differs.
`loess(1..10, Y, {span:.3, degree:1, surface:"direct"})`: old Infinity, mid NaN, new s = 0 and SE = 0 (an exact curve). One predictor with weights (n 8, span .5, degree 2): old Infinity, mid and new 24.6 to 51.8.
Cause: deltas() adds squares of I - L, so rounding never cancels to 0. A oneDelta below rounding (about n eps) should count as 0.

## F2
```js
x=[20,14,20,20,20,20,20,12,23,8,23,20,20,32,20,26,23,20,38,22]
y=[49,50.3,50.7,49.8,52,51,49.8,48,50.2,50.1,50.5,49.4,48.9,49.5,49.9,50.9,49.7,51.3,49.6,48.8]   // loess(x,y), all defaults
```
| x | old | mid | new | own exact local fit |
|---|---|---|---|---|
| 26 | 51.360 | 50.900 | 52.647 | 50.900 |
| 32 | 50.748 | 49.852 | 51.737 | 49.852 |

y is 50.9 at 26 and 49.5 at 32, and the largest y anywhere is 52. The new fit is interpolated, with no warning. The vertex at 23 has the value 50.133 in all three; its slope is 0.667 in old and 1.333 in mid and new (mid then passed to the local fit in this cell, new does not).
Which slope is right: two distinct neighbouring values determine a line and no parabola. For y = 2x + 1 on the same x new and mid give the line, old is off by -1.93 and -1.48 at 26 and 32. So the new slope is the right one for a line, and the old one (half) is damped. But the interpolant now carries twice the noise over the cell 23 to 38.
Size, pure noise of sd 1, spans .3 to .75, degree 2, ages of which 60 % are 40 (`agerep`, n 20 to 200, 984 sets): 123 sets move by .1 to 5 sd; mean largest distance from the local fit old 1.18, mid 0.57, new 0.87; new is further than old by more than .1 in 32 of the 123. So the change is an improvement on average and a loss in about a quarter. This is not an accepted limit: the value does not equal 1.49.1's, no warning covers it, and I found no sentence that documents it. Either say so in the differences, or use the local fit where a vertex has fallen to a lower degree (as mid).

## F3
`t3.mjs`: x = exp(2z), n = 3000, y = sin(x) + z. Seconds old / new: {} 1.68 / 15.38; {family:"symmetric"} 2.78 / 35.18. One run each, on a machine running other work. All other cases are faster than old (uniform, repeated, lognormal(1): 0.4 to 1.6 s for 1.1 to 6.1 s).

## F4
`loess([0,5,1,7,5,7,3,9],[49.2,49.2,52.9,51.1,49.1,48.4,50.7,51.3],{span:.2,degree:2,family:"symmetric"})` warns "the interpolated surface is unstable for these values of x (near-ties or wide gaps)"; the gaussian fit of the same x interpolates without a warning, so x is not the reason. Both observations at 7 have robustness weight 0. The second warning (NaN) is true. With x integers 0 to 9, n = 20, degree 1, spans .2, .3, .5: 41 of 3000 symmetric fits, all 41 with NaN as well. mid and old have no such warning; mid has the same NaN (old 0 there).

## F5
x = 1..20 times k: s must not depend on k. s = 1.01996 for k = 1, 1e100, 1e150, 1e-150; NaN for 1e160; 1.02072 (oneDelta 14.7064 for 14.7283) for 1e-170. The fitted values and enp are right.

## The symmetric sets that differ from the Gaussian fit with their final weights
The symmetric fit is right. With the same surface given to both, the two agree to 1e-7 in all of some 2600 sets, fits and predictions. Without it they differ only where the symmetric fit is direct and the Gaussian one interpolates (18 of 93295 sets, n 5 to 30, no other kind). The symmetric fit then equals my exact local fits with the final weights (difference 0), the Gaussian one is off by the whole difference. Reason: the symmetric fit is judged at the robustness weights of its interpolated iterations; after the switch the iterations are run again and end in other weights, for which the ratio is below 5. That is the accepted limit "below 5 R's value stays", not an inconsistency. (Differences up to 4.1 occur, for lognormal(2), n = 30.)

## Tested without a fault
- localFit, orthogonalRows, centredFit, kernelWeights with ties: direct fits equal my own local least squares to 1e-7 wherever that has an estimate and its weights are below 90.
- One operator per fit (6531 fits, 203 switched, both families, weights with zeros): fitted, trace, enp, oneDelta, twoDelta, s, predictions, SE rebuilt from unit vectors.
- interpolantDeltas, deltas (non-saturated), cellOf, interpolantRow.
- Invariance (5111 fits): origin +2000, +45000, units 1e6, 1e-6, 1.8x+32, x/3.7, affine y, weights times 1e-6 and 1234.5, row order: values, statistics, surface, warnings. (Mirroring x changes the fit: R's tree is not symmetric.)
- 2 to 4 predictors against mid (n 10 to 300, options combined): the same but for F1.
- Switches in ordinary data with spans from .3, gaussian: none but for ages with many repeats (there right, old far off) and 1 of 132 sets of lognormal(1). "Uncertain" warning: from n = 20 on only for spans up to .2 and n up to 30; for n = 8 and 12 also with spans .3 and .5.
- Warnings: once in the fit, once in anovaLoess; `surface` agrees with the warning in every fit.
- Gross outliers with the symmetric family, zero weight on a far point, n = 2 to 4, constant x, two levels.

## Not reached
R itself (whether 1.49.1's half slope of F2 is R's); an unstable operator in a middle iteration only (judge looks at the first and last); enpTarget, cell and the formula interface with this round's code; n = 3000 with weights.
