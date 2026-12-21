# GLM fixes 1.44.3: distributions

Findings: distributions3 G1, distributions3 G2, distributions3 G3. Files: src/distributions/wilcox.ts, src/distributions/uniform.ts, src/distributions/weibull.ts. Related tests: 22.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 3 failed, 0 passed (each new test should fail there).

Notes: G1: wilcox.ts now calls rejectNullOptions for log/lowerTail/logP so null throws instead of silently acting as false. G2: uniform.ts adds rejectNullOptions for log/lowerTail/logP (naOptions only covered min/max). G3: weibull.ts adds rejectNullOptions for log/lowerTail/logP (naOptions only covered scale).

```
src/distributions/uniform.ts | 8 +++++++-
 src/distributions/weibull.ts | 8 +++++++-
 src/distributions/wilcox.ts  | 8 +++++++-
 3 files changed, 21 insertions(+), 3 deletions(-)
```
