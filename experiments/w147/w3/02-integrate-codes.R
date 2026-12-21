# UNRESOLVED-num-1: which QUADPACK message R's integrate gives where the subintervals reach the resolution of the
# doubles near a singularity or a jump (rStats.js: "extremely bad integrand behaviour"), and on an integrand of 1e300
# over the whole line. Public calls only: value, abs.error, subdivisions and message of each.
fs <- list(
  sqrt = function(u) 1 / sqrt(abs(u)),
  inv = function(u) 1 / abs(u),
  jump = function(u) ifelse(u > 0, 1, -1),
  log = function(u) log(abs(u)))
show <- function(lab, r) cat(lab, "|", sprintf("%.17g", r$value), sprintf("%.17g", r$abs.error), r$subdivisions, "|", r$message, "\n")
for (nm in names(fs)) for (c0 in c(1e8, 1e4, 1, 0)) for (rev in c(FALSE, TRUE)) for (tol in c(1e-4, 1e-10)) for (sub in c(100, 200)) {
  g <- fs[[nm]]
  f <- function(x) g(x - c0)
  lim <- c(c0 - 1.762, c0 + 1.786)
  if (rev) lim <- rev(lim)
  lab <- sprintf("%s c=%g rev=%s tol=%g sub=%d", nm, c0, rev, tol, sub)
  r <- tryCatch(integrate(f, lim[1], lim[2], rel.tol = tol, abs.tol = tol, subdivisions = sub, stop.on.error = FALSE), error = function(e) e)
  if (inherits(r, "error")) cat(lab, "| ERROR", conditionMessage(r), "\n") else show(lab, r)
}
# the whole line, 1e300 sin(5 (x - 1e8)) (NaN above 1e8 + na never reached) and smaller scales
for (s in c(1e300, 1e200, 1)) for (na in c(Inf)) {
  f <- function(x) { u <- x - 1e8; s * sin(5 * u) }
  r <- integrate(f, -Inf, Inf, rel.tol = 1e-4, abs.tol = 1e-10, stop.on.error = FALSE)
  show(sprintf("osc s=%g", s), r)
}
