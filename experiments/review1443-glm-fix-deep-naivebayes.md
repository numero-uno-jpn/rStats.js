# GLM fixes 1.44.3: deep-naivebayes

Findings: multivariate-deep G2. Files: src/multivariate/naiveBayes.ts. Related tests: 6.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 1 failed, 0 passed (each new test should fail there).

Notes: G2: naAction (omit/fail) is now applied on the (x, y) input form exactly as on the formula form, dropping rows with a missing response or predictor before building the tables.

```
src/multivariate/naiveBayes.ts | 15 +++++++++++++++
 1 file changed, 15 insertions(+)
```
