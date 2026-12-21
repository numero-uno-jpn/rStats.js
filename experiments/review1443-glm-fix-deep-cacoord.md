# GLM fixes 1.44.3: deep-cacoord

Findings: multivariate-deep H2. Files: src/multivariate/ca.ts. Related tests: 8.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 1 failed, 0 passed (each new test should fail there).

Notes: H2: caCoord now validates dim indices against the retained coordinate columns (min(nd, sv.length)), so requesting a dropped dimension throws R's 'subscript out of bounds' instead of returning NaN-filled coordinates.

```
src/multivariate/ca.ts | 4 +++-
 1 file changed, 3 insertions(+), 1 deletion(-)
```
