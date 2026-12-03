source("/oracle/_htest.R")
suppressPackageStartupMessages(library(clinfun))

# clinfun's ph2single (fixture ph2single; 1.35.0, oracle/samplesize-behaviour.md section "1.35.0"): the exact
# single-stage phase II designs, the first nsoln pairs (n, r) by n, then r, with P(X > r | pu) <= ep1 and
# P(X <= r | pa) <= ep2. R does not return for infeasible inputs (pu >= pa, ep1 = 0), so the fixture has none.
#   Arguments: pu, pa, ep1, ep2, nsoln. Expected: n, r, typeI, typeII (R's columns; R's type I error is 1 − pbinom,
#   whose digits the reference replaces: reference typeI = pbinom(r, n, pu, lower.tail = FALSE)).

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
add(pu = 0.2, pa = 0.4, ep1 = 0.1, ep2 = 0.1)
add(pu = 0.2, pa = 0.4, ep1 = 0.1, ep2 = 0.1, nsoln = 10)
add(pu = 0.05, pa = 0.25, ep1 = 0.05, ep2 = 0.2)
add(pu = 0.6, pa = 0.8, ep1 = 0.05, ep2 = 0.1, nsoln = 3)
add(pu = 0.1, pa = 0.3, ep1 = 0.05, ep2 = 0.2, nsoln = 1)
add(pu = 0.01, pa = 0.1, ep1 = 1e-4, ep2 = 0.1, nsoln = 4)        # a small type I error (1 − pbinom loses digits)
add(pu = 0.3, pa = 0.35, ep1 = 0.05, ep2 = 0.2, nsoln = 2)         # large n
add(pu = 0, pa = 0.2, ep1 = 0.05, ep2 = 0.1, nsoln = 3)            # pu = 0
add(pu = 0.5, pa = 1, ep1 = 0.05, ep2 = 0.1, nsoln = 3)            # pa = 1

write_htest_fixture("ph2single", cases, function(a) {
  r <- call_with(ph2single, list(pu = a$pu, pa = a$pa, ep1 = a$ep1, ep2 = a$ep2, nsoln = a$nsoln))
  list(n = I(num2str(r$n)), r = I(num2str(r$r)), typeI = I(num2str(r[[3]])), typeII = I(num2str(r[[4]])))
}, ref = function(a) {
  r <- call_with(ph2single, list(pu = a$pu, pa = a$pa, ep1 = a$ep1, ep2 = a$ep2, nsoln = a$nsoln))
  list(typeI = I(num2str(pbinom(r$r, r$n, a$pu, lower.tail = FALSE))))
})
