# GLM fixes 1.44.3: linalg

Findings: linalg G3, linalg G4. Files: src/linalg/ops.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 2 failed, 0 passed (each new test should fail there).

Notes: G3: elementwise() now returns [] when the vector operand has zero length (R: zero-length result) instead of a NaN-filled matrix. G4: outer() looks fun up only among OUTER_OPS's own keys (Object.hasOwn) and throws R's match.fun message "object 'x' of mode 'function' was not found" for anything else, so prototype names like "constructor" are no longer silently accepted.

```
src/linalg/ops.ts | 8 +++++---
 1 file changed, 5 insertions(+), 3 deletions(-)
```
