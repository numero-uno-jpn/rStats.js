# Block D2 log (in order of time)

- 1a survfit ctype 2 / stype 1: test/fix1492-surv2-survfit.test.ts, 4 of 16 failed before; fixed. (Two faults of the test itself first: id needs start; non-integer weights cannot be perturbed with stype 2, so the curve is computed in the test.)
