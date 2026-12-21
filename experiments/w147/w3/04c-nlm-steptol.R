# UNRESOLVED-num-6: nlm with a negative steptol on f of 1e300 or at an offset of 1e8 (the fuzz cases' "non-finite value
# supplied by 'nlm'"): the same calls with steptol 0 and 1e-6. Public calls only.
show <- function(lab, r) {
  if (inherits(r, "error")) cat(lab, "| ERROR", conditionMessage(r), "\n")
  else cat(lab, "| code", r$code, "iter", r$iterations, "est", sprintf("%.10g", r$estimate), "min", sprintf("%.10g", r$minimum), "\n")
}
for (s in c(1, 1e300)) for (sh in c(0, 1e8)) for (st in c(-1, 0, 1e-6)) for (fsc in c(1, -1)) {
  f <- function(x) { d <- x - sh - c(0.98, -0.45); s * sum(c(1.4, 1) * d^2) }
  show(sprintf("s=%g shift=%g steptol=%g fscale=%g", s, sh, st, fsc), tryCatch(nlm(f, sh + c(2.4, 1.3), steptol = st, fscale = fsc, stepmax = 2), error = function(e) e))
}
