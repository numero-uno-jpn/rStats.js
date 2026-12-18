# UNRESOLVED-num-6: the bound of nlm's ndigit (0 stops, 1 runs) and what a negative one means. Public calls only.
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2
show <- function(lab, r) {
  if (inherits(r, "error")) cat(lab, "| ERROR", conditionMessage(r), "\n")
  else cat(lab, "| code", r$code, "iter", r$iterations, "est", sprintf("%.17g", r$estimate), "min", sprintf("%.17g", r$minimum), "\n")
}
for (nd in c(-100, -15, -2, -1, -0.5, 0, 0.1, 0.3, 0.5, 0.7, 0.9, 0.99, 1, 1.5, 12, 15, 15.65, 16, 20, 300, NA)) {
  show(sprintf("rosen ndigit=%g", nd), tryCatch(if (is.na(nd)) nlm(fr, c(-1.2, 1)) else nlm(fr, c(-1.2, 1), ndigit = nd), error = function(e) e))
}
