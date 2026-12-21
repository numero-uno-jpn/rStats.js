# GLM fixes 1.44.3: optim

Findings: optim H3. Files: src/optim/optim.ts. Related tests: 40.

Round 1: 0 edit problems; pass


**Passed.** Against the old source: 1 failed, 0 passed (each new test should fail there).

Notes: H3: control.fnscale/maxit/abstol given as null now become NaN (R's NA) instead of falling back to their defaults via ??, so Nelder-Mead's initial evaluation is NaN and optim throws "function cannot be evaluated at initial parameters" as R does (temp already errors on null through its positivity check).

```
src/optim/optim.ts | 6 +++---
 1 file changed, 3 insertions(+), 3 deletions(-)
```
