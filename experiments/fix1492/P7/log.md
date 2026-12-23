# P7: review4 causalmulti, agree, distdesc (2026-12-23)

R was not run in this block: the expected values are definitions, brute force, invariance to units, or the R references already in the repository (fuzz1351).

- A1, A5 fixed. First attempt (always refine) moved R's roots; now only where the power is missed by more than 0.5%. power.mjs: 300 designs x every unknown x 15 functions, worst relative miss 0.005, before 1.0. 46 cases of fuzz1351-tests-Bpwr and -Bpower (all a solved sig.level) then differed from R, whose level misses the power by more than 0.5%: the predicate `smallLevel` of those two tests was widened to such cases (rStats.js's own level must give the power to 1e-8). pwrRTest n, and k and u outside R's search interval, still give the "opposite sign" error, as before.
- C3 fixed: terms are compared by the data columns they read. C1, C2, C4 confirmed (the calls in the report were of the right form) and fixed.
- C6 not changed (an existing test asks for it): TSDoc of sobelTest. Open for the user.
- C5, C9 fixed. First attempt left the values of weight 0 in the partition: 2 of 1500 inputs chose another k, as ties of equal cost were broken otherwise (ck.mjs); then they were left out: 0 of 3000. The advice "Consider increasing k" counted them too: fixed.
- C7, C8, C10, C11 fixed.
- A2, A3 fixed. A4: the report has no such row (its script labels a level of 2.5e-4 so, covered by A1/A5).
- X1 fixed. X2 fixed; prefix.mjs tried prefixes on 19 other options whose check lets prefixes through: each is taken as the full value or refused.
- X3 fixed: f.mjs measures both forms; the limit is used where it is closer. dens.mjs: the densities were right already. Open: both df huge (df1/df2 below 1e8, df2 above about 1e24) is not covered by the limit: pf(1 + sqrt(2/df2), 1e36, 1e30) is 0.827 for 0.841, as before.
- X4 fixed through the generator (option-keys.mjs --write).
- X5 fixed. lowess.mjs: 124 of 40000 random fits change, 120 of them with spans of 2 to 4 points. First attempt at the test asked too much: with f = 0.5 an outlier of 1e6 stops the iterations by R's own rule, before as after.
- X6 fixed.
- same.mjs: 20 functions on 30 to 400 ordinary inputs, no bit changed against the commit before the block. The new tests on that commit: 37 of 50 fail (the others are the parts that must not change).
