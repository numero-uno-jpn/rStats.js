# GLM fixes 1.44.3: multivariate

Findings: multivariate G4, multivariate H4, multivariate H5. Files: src/multivariate/dist.ts, src/multivariate/lda.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 3 failed, 0 passed (each new test should fail there).

Notes: G4: dist's coerce() now maps ""/whitespace-only strings to NaN (R's NA) instead of 0, so pairs involving them get NaN distances. H5: dist's coercion warning flag now fires only when a string value coerces to NaN, not for any string input (all three input branches). H4: both lda CV loops detect when removing an observation would empty its own class (count 1) and return R's NA prediction (null class, NaN posterior row over the full fit's levels) instead of refitting and hitting the prior-length error; LdaCVResult.class widened to (string | null)[] to represent R's NA class.

```
src/multivariate/dist.ts | 12 ++++++++----
 src/multivariate/lda.ts  | 35 ++++++++++++++++++++++++++++++++---
 2 files changed, 40 insertions(+), 7 deletions(-)
```
