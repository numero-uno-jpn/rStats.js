# UNRESOLVED-num-6: nlm with ndigit <= 0 or a negative steptol. Public calls only: code, iterations, estimate, or the
# error, on two smooth functions, for ndigit -2..3 and steptol -1, 0, 1e-300, 1e-6 with gradtol 0 and 1e-6.
fq <- function(x) sum((x - c(1, 2))^2)
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2
fs <- list(quad = fq, rosen = fr)
show <- function(lab, r) {
  if (inherits(r, "error")) cat(lab, "| ERROR", conditionMessage(r), "\n")
  else cat(lab, "| code", r$code, "iter", r$iterations, "est", sprintf("%.10g", r$estimate), "min", sprintf("%.10g", r$minimum), "\n")
}
for (nm in names(fs)) for (nd in c(-2, -1, 0, 1, 2, 3)) {
  show(sprintf("%s ndigit=%g", nm, nd), tryCatch(nlm(fs[[nm]], c(-1.2, 1), ndigit = nd), error = function(e) e))
}
for (nm in names(fs)) for (st in c(-1, 0, 1e-300, 1e-6)) for (gt in c(0, 1e-6)) {
  show(sprintf("%s steptol=%g gradtol=%g", nm, st, gt), tryCatch(nlm(fs[[nm]], c(-1.2, 1), steptol = st, gradtol = gt), error = function(e) e))
}
