source("/oracle/_htest.R")
suppressPackageStartupMessages(library(exact2x2))

# exact2x2's powerPaired2x2 over n = 1..nmax (fixture ssPaired2x2; 1.35.0, the sample-size search ssizePaired2x2 of
# oracle/samplesize-behaviour.md section "1.35.0: a sample-size search for the exact McNemar test"). exact2x2 has no
# sample-size function: the test finds the smallest n with R's power at least the target, and the smallest n from
# which it stays there, from these sequences.
#   Arguments: pb, pc, nmax, sig.level, alternative, strict, errbound, tsmethod. Expected: power (n = 1..nmax).

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
add(pb = 0.1, pc = 0.3, nmax = 120)
add(pb = 0.2, pc = 0.05, nmax = 150, sig.level = 0.01)
add(pb = 0.15, pc = 0.25, nmax = 300, alternative = "one.sided")
add(pb = 0.3, pc = 0.1, nmax = 80, strict = TRUE)
add(pb = 0.3, pc = 0.1, nmax = 80, errbound = 0)
add(pb = 0.3, pc = 0.1, nmax = 80, tsmethod = "minlike")
add(pb = 0.05, pc = 0.45, nmax = 40)

write_htest_fixture("ssPaired2x2", cases, function(a) {
  pw <- vapply(seq_len(a$nmax), function(m) call_with(powerPaired2x2, list(pb = a$pb, pc = a$pc, npairs = m,
    sig.level = a$sig.level, alternative = a$alternative, strict = a$strict, errbound = a$errbound, tsmethod = a$tsmethod))$power, 0)
  list(power = I(num2str(pw)))
})
