# GLM fixes 1.44.3: plot

Findings: plot G1, plot G2. Files: src/plot/distribution.ts. Related tests: 5.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 2 failed, 0 passed (each new test should fail there).

Notes: G1: densityPlotData xLabel now uses lowercase "n =" like R's plot.density title. G2: qqPlotData labels changed to R's title case "Theoretical Quantiles" / "Sample Quantiles".

```
src/plot/distribution.ts | 8 +++++---
 1 file changed, 5 insertions(+), 3 deletions(-)
```
