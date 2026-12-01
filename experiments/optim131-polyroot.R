# 1.31.0 experiment 7: polyroot (complex roots, their order, accuracy for clustered and multiple roots, degenerate input).
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  warns <- character(0)
  val <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (inherits(val, "caught")) list(error = val$message, warnings = I(warns)) else list(re = Re(val), im = Im(val), warnings = I(warns))
}
out <- list()
out$p121 <- cap(polyroot(c(1, 2, 1)))
out$p121_zeros <- cap(polyroot(c(1, 2, 1, 0, 0)))
for (n1 in 1:6) out[[paste0("seq", n1)]] <- cap(polyroot(1:n1))
out$binom8 <- cap(polyroot(choose(8, 0:8)))
out$binom12 <- cap(polyroot(choose(12, 0:12)))
out$unity12 <- cap(polyroot(c(-1, rep(0, 11), 1)))
out$unity5 <- cap(polyroot(c(-1, 0, 0, 0, 0, 1)))
out$cubic_real <- cap(polyroot(c(-6, 11, -6, 1)))
out$cubic_rev <- cap(polyroot(c(1, -6, 11, -6)))
out$wilkinson10 <- cap(polyroot(c(3628800, -10628640, 12753576, -8409500, 3416930, -902055, 157773, -18150, 1320, -55, 1)))
out$wilkinson15 <- { z <- polyroot(Reduce(function(p, r) c(0, p) - r * c(p, 0), 1:15, 1)); list(re = Re(z), im = Im(z)) }
out$multiple3 <- cap(polyroot(c(-1, 3, -3, 1)))
out$multiple4 <- cap(polyroot(c(1, -4, 6, -4, 1)))
out$cluster <- cap(polyroot(Reduce(function(p, r) c(0, p) - r * c(p, 0), c(1, 1 + 1e-4, 1 + 2e-4, 3), 1)))
out$conj <- cap(polyroot(c(5, -2, 1)))
out$conj_pair_order <- cap(polyroot(c(1, 0, 1)))
out$complex_coef <- cap(polyroot(c(1i, 1, 1)))
out$complex_coef2 <- cap(polyroot(c(2 + 1i, 0, 1)))
out$zero_constant <- cap(polyroot(c(0, 1)))
out$zero_constant2 <- cap(polyroot(c(0, 0, 1)))
out$zero_constant3 <- cap(polyroot(c(0, 0, 0, 2, 1)))
out$constant <- cap(polyroot(5))
out$constant_zero <- cap(polyroot(0))
out$empty <- cap(polyroot(numeric(0)))
out$linear <- cap(polyroot(c(2, -4)))
out$quad_small_lead <- cap(polyroot(c(1, 2, 1e-20)))
out$lead_1e_300 <- cap(polyroot(c(1, 1e-300)))
out$scale_1e150 <- cap(polyroot(c(2e150, -3e150, 1e150)))
out$scale_1e_150 <- cap(polyroot(c(2e-150, -3e-150, 1e-150)))
out$scale_1e300 <- cap(polyroot(c(2e300, -3e300, 1e300)))
out$huge_range <- cap(polyroot(c(1e-200, 1, 1e200)))
out$wide_roots <- cap(polyroot(Reduce(function(p, r) c(0, p) - r * c(p, 0), c(1e-3, 1, 1e3), 1)))
out$na <- cap(polyroot(c(1, NA, 1)))
out$nan <- cap(polyroot(c(1, NaN, 1)))
out$inf <- cap(polyroot(c(1, Inf, 1)))
out$char <- cap(polyroot("a"))
out$deg20 <- { z <- polyroot(c(1, rep(0, 19), 1)); list(re = Re(z), im = Im(z)) }
out$deg50 <- { z <- polyroot(c(-1, rep(0, 49), 1)); list(maxmod_err = max(abs(Mod(z) - 1)), n = length(z)) }
out$deg100_rand <- { set.seed(1); co <- rnorm(101); z <- polyroot(co); ev <- sapply(z, function(r) abs(sum(co * r^(0:100)))); list(n = length(z), max_resid = max(ev), mods = sort(Mod(z))[c(1, 50, 100)]) }
out$deg10_rand <- { set.seed(2); co <- rnorm(11); z <- polyroot(co); list(re = Re(z), im = Im(z), co = co) }
out$integer_input <- cap(polyroot(1:3))
out$logical_input <- cap(polyroot(c(TRUE, FALSE, TRUE)))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
