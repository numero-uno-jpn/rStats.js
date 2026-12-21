# GLM fixes 1.44.3: deep-distsummary

Findings: distributions2-deep G1. Files: src/distributions/summary.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 1 failed, 0 passed (each new test should fail there).

Notes: G1: distSummary("nbinom") now throws a TypeError with dnbinom's message when both prob and mu are given.

```
src/distributions/summary.ts | 2 ++
 1 file changed, 2 insertions(+)
```
