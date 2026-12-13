# GLM fixes 1.44.3: random

Findings: random G1, random H4. Files: src/random/sample.ts, src/random/mvrnorm.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 2 failed, 0 passed (each new test should fail there).

Notes: G1: sample/sampleInt now reject a missing-value (null/NaN) replace with R's "invalid 'replace' argument" instead of silently sampling without replacement. H4: mvrnorm now rejects a missing-value (null/NaN) tol with R's "missing value where TRUE/FALSE needed" instead of using the default 1e-6 or misdiagnosing Sigma.

```
src/random/mvrnorm.ts | 2 ++
 src/random/sample.ts  | 2 ++
 2 files changed, 4 insertions(+)
```
