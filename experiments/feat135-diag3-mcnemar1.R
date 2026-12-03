# 1.35.0 diag3: exact2x2's powerPaired2x2 with errbound = 0 against the default (1e-6) and with pb and pc swapped
# (the fixture ssPaired2x2 had pb = 0.3, pc = 0.1 with errbound = 0 far below the mirror case's default values)
suppressPackageStartupMessages(library(exact2x2))
for (n in c(6, 10, 17, 40))
  cat(n, sprintf("%.10f", c(powerPaired2x2(pb = 0.3, pc = 0.1, npairs = n)$power, powerPaired2x2(pb = 0.3, pc = 0.1, npairs = n, errbound = 0)$power,
    powerPaired2x2(pb = 0.1, pc = 0.3, npairs = n)$power, powerPaired2x2(pb = 0.1, pc = 0.3, npairs = n, errbound = 0)$power,
    powerPaired2x2(pb = 0.3, pc = 0.1, npairs = n, errbound = 1e-12)$power)), "\n")
