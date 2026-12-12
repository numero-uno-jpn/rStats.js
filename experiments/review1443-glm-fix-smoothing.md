# GLM fixes 1.44.3: smoothing

Findings: smoothing G3, smoothing H2, smoothing H3. Files: src/smoothing/loess.ts. Related tests: 13.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 3 failed, 0 passed (each new test should fail there).

Notes: G3: surface and statistics values validated with R's match.arg message. H2: formula rows with a NaN weight are dropped from x, y, weights and the na.omit rows. H3: a span giving floor(n*span+1e-5) = 0 points throws R's "span is too small".

```
src/smoothing/loess.ts | 17 +++++++++++++++++
 1 file changed, 17 insertions(+)
```
