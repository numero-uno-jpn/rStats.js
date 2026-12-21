# GLM fixes 1.44.3: numerics

Findings: numerics G1, numerics G2, numerics G4, numerics G5, numerics H1. Files: src/numerics/integrate.ts, src/numerics/interp.ts, src/numerics/deriv.ts, src/numerics/ode.ts. Related tests: 40.

Round 1: 0 edit problems; fail


Round 2: 0 edit problems; pass


**Passed.** Against the old source: 5 failed, 0 passed (each new test should fail there).

Notes: G4/G5: the rejectNullOptions calls gave "missing value where TRUE/FALSE needed"; per the findings R gives match.arg errors for an NA method, so grad/jacobian/hessian and ode now throw 'arg' should be one of ... on a null method (the unused rejectNullOptions imports removed). Test: non-null assertions added to fix the tsc TS2532 errors.

```
src/numerics/deriv.ts     |  4 ++++
 src/numerics/integrate.ts |  5 +++--
 src/numerics/interp.ts    | 25 +++++++++++++++++++++----
 src/numerics/ode.ts       |  2 ++
 4 files changed, 30 insertions(+), 6 deletions(-)
```
