# cs145 review (changed run-time code, dev/cs-1.45)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| R1 | src/plot/meta.ts (funnelPlotData, LB14, after `const refOpt`) | matchChoice validates `reference` but its result is discarded; the code still tests `refOpt === "random"`, so a valid abbreviation ("ran") is accepted and then silently treated as "common" | confirmed | high |
| R2 | src/plot/models.ts (lmDiagnosticsData, LB13, `idN` check) | the default `idN` 3 is checked against the number of used points, so a fit with 2 used points (2 obs, or a zero weight) is now a RangeError with the default options; before it worked | confirmed | medium |

## R1
```js
const meta = R.metagen([0.1,0.3,0.5,0.2],[0.1,0.1,0.2,0.15]);   // TE.common 0.2278, TE.random 0.2347
P.funnelPlotData(meta,{reference:"random"}).layers.region[0].xmin // 0.2347081863090717
P.funnelPlotData(meta,{reference:"ran"}).layers.region[0].xmin    // 0.22783505154639178  (the common effect)
```
Fix: use the matched value (`const refChoice = matchChoice(...)`) in the branch below. Script: tmp/review/t3.mjs

## R2
```js
const fit = R.lm("y ~ x",{x:[1,2,3],y:[1,3,2]},{weights:[1,1,0]});
P.lmDiagnosticsData(fit)   // RangeError: 'idN' must be from 0 to 2   (default idN, nothing given)
```
Same for lm of 2 observations. Fix: clamp the default (`options.idN === undefined ? Math.min(3, used.length) : ...`). Scripts: t2.mjs, t3.mjs

Checked, no finding: tabulate/pretty 2^27 limits (boundary exact), epi type/alpha, powerRocTest focus (null was already an error upstream), mleProfile alpha 1, loglin start 0/-0, ocsbTest default maxlag, nsdiffs, diffinv, calendar functions, metaforLevel 0/100, contrasts null (already rejected upstream), emmeans ref.

Confirmed findings: 2
