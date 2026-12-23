# Block D2 log (in order of time)

- 1a survfit ctype 2 / stype 1: test/fix1492-surv2-survfit.test.ts, 4 of 16 failed before; fixed. (Two faults of the test itself first: id needs start; non-integer weights cannot be perturbed with stype 2, so the curve is computed in the test.)
- 1b btm: test/fix1492-surv2-btm.test.ts 2 of 2 failed before; patch applied; the separated case of qccbt118Edge now uses data that are separated (glm warnings), one KNOWN entry.
- coordinator items (for block E): survdiff rho added (test failed before); metagen seTE 0 already reported as invalidValue since block D (test passed unchanged); polrPredict newdata with factor(dose) works (C2).
