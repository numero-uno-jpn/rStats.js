# Review of d.diff (meta-analysis, time series, distributions, random, format, plot, optim, smoothing, io, src/internal)

| id | file:line | one line | status | severity | new / older |
|---|---|---|---|---|---|
| D1 | src/models/metaAnalysis.ts:761, src/meta/metagen.ts:306 and 332, src/meta/metaextra.ts:166 | `metagen` (default REML): the scoring cycles and its last iterate is returned without a warning, far from the REML maximum | confirmed | high | wrong value older; this change exempts exactly these fits from the new error |
| D2 | src/models/metaAnalysis.ts:761 | `rma` with the defaults now throws on about 0.3 % of ordinary small data sets, though a maximum exists | confirmed | medium | new (documented as metafor's error) |
| D3 | src/internal/missing.ts (`naNumbers`) | `""` is still 0 where a row or a vector holds only `""`: one-column matrices, `mean(["",""])` | confirmed | medium | older, fix incomplete |
| D4 | src/format/sense.ts:17 and 36 | `format(loglmAnova(...))`: the p-value column is now headed "p" and printed as a plain number | confirmed | low | new |
| D5 | src/meta/metaextra.ts (`sequenceOf`, `trimfill`) | an option given as `undefined` replaces the fit's setting by the library default | confirmed | low | older, left by the rewrite |
| D6 | src/timeseries/forecastSimple.ts:368 | `hw(y, { h })` without `frequency` now says "'frequency' must be a whole number" | confirmed | low | new |
| D7 | src/meta/rmaMv.ts (`smoothStarts`) | `rmaMv` with HCS, HAR, UN is 2 to 40 times slower (up to 2.2 s for one small fit) | confirmed | low | new, price of a right fix |

## D1
    const y = [0.16,0.2,-0.03,0.25,0.63,0.09], se = [0.41,0.31,0.37,0.5,0.12,0.4];
    metagen(y, se)
old and new: tau2 0.000983, TE.random 0.4591, pval.random 5.1e-6, warnings [].
Right: tau2 0.045297, TE.random 0.3275, p 0.0333.
Why: the restricted log-likelihood written out from its definition is 1.5037 at 0.00098, 1.8330 at 0.01, 2.0224 at
0.02, 2.1527 at 0.045297, 2.1298 at 0.06. `rma(y, v, {control:{stepadj:.5}})` gives 0.0452972 too.
Fisher scoring overshoots and cycles; after 1000 iterations the last iterate is returned. 70 of 36725 random sets of
4 to 13 studies had a tau2 that is not a root of the REML score; old and new agree in all 70. `metaSubgroup` gives
the same tau2.w (0.000983). Suggested: halve a step that lowers the likelihood, or solve the score by bracketing.

## D2
The same data: `rma(y, v)`: old tau2 0.000981 (wrong as well), new "Error: Fisher scoring algorithm did not converge".
292 of 118462 random sets (4 to 20 studies, some with a moderator); 90 of 30000 homogeneous sets of 6 studies.
In 187 of the 292 the old value was within 0.002 of the maximum. The changelog intends the error, but the maximum
exists and the message's advice to raise maxiter does not always help (one of three cases still failed at 1000).
`stepadj: 0.5` does. Curing D1's cycle would remove this too.

## D3
    rma([1,2,3,4],[1,1,1,1],{mods:[[1],[""],[3],[4]]}).beta   -> 1.3, 0.6 (old and new)
    the same with null in place of ""                         -> Error: infinite or missing values in 'x'
    scale([[1],[""],[3]])      -> center 0, scale 2.236;  with null: center 2, scale 1.414
    scale([[1,5],["",""],[3,7]]) -> center 0, 0;          scale([[1,5],["",6],[3,7]]) is right (center 2, 6)
    mean(["",""]), median(["","","",""]) -> 0;            with null: NaN
0.6 is the slope with x = 1,0,3,4 (Sxy 6 / Sxx 10): the missing moderator was taken as 0.
The changelog says `""` among numbers is now missing. The test looks for a number within one row, and a one-column
matrix has none in the row where the value is missing. It should look at the whole matrix.

## D4
    format(loglmAnova(m1, m2)) of a 2x2x2 table
old: column "p-value", "< 0.0001"; new: column "p", "7.55e-15". It is a p-value (of deltaDeviance on deltaDf).
TESTED has no name of that table: add "deltaDeviance".

## D5
    const m = metagen(te, se, {methodTau:"DL", methodRandomCi:"HK", levelMa:.9})
    metacum(m, {pooled:"random", methodTau: undefined, levelMa: undefined, methodRandomCi: undefined})
differs from metacum(m, {pooled:"random"}) (TE at step 3: 0.2180 against 0.2260); metainf and trimfill also.
`{ ...settingsOf(m, given), ...given }` lets undefined win. Drop the undefined entries of `given` first.

## D6
old: "Can't fit a seasonal model to non-seasonal data." (says what is wrong); new: the test for a whole number comes
first and catches a missing frequency.

## D7
k = 12: HCS 0.7 -> 29 ms, HAR 2.2 -> 36 ms, UN 3.1 -> 5.6 ms per fit. The likelihood was higher in 389 of 1341 fits and
lower in none, so the change is right.
