# GLM fixes 1.44.3: deep-dhyper

Findings: distributions1-deep G1. Files: src/distributions/hypergeometric.ts. Related tests: 8.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 1 failed, 0 passed (each new test should fail there).

Notes: G1: moved the binomialLimit shortcut in dhyper1 after the support check so x outside [max(0,k-n), min(k,m)] returns 0 (-Infinity with log) instead of the binomial approximation.

```
src/distributions/hypergeometric.ts | 3 ++-
 1 file changed, 2 insertions(+), 1 deletion(-)
```
