# 1.35.1 P2e (NEW-num-13): the bounds of rel.tol and diff.g that R accepts (bisection on the outputs), the order in
# which R names a refused control, the format of the value in the message, and the other checks; public calls only
f <- function(x) (x[1] - 1) * (x[1] - 1) + (x[2] - 2) * (x[2] - 2) + 3
refused <- function(k, v) { ctl <- list(); ctl[[k]] <- v; grepl("out of range", nlminb(c(0.5, 0.5), f, control = ctl)$message) }
edge <- function(k, lo, hi) {  # lo and hi on either side of a bound; bisect on the doubles' log scale, then exactly
  for (i in 1:200) { m <- if (lo > 0 && hi > 0 && hi / lo > 2) sqrt(lo * hi) else (lo + hi) / 2; if (m == lo || m == hi) break
    if (refused(k, m) == refused(k, lo)) lo <- m else hi <- m }
  cat(k, "bound between", sprintf("%.17g", lo), "(refused", refused(k, lo), ") and", sprintf("%.17g", hi), "(refused", refused(k, hi), ")\n")
}
edge("rel.tol", 1e-300, 1e-10)
edge("rel.tol", 1e-10, 0.5)
edge("diff.g", 1e-300, 1e-10)
edge("scale.init", -1e300, -1)
for (v in c(-1e300, -1e10)) cat("scale.init", v, refused("scale.init", v), "\n")
for (v in c(1e300, .Machine$double.xmax)) cat("step.min/max big", v, refused("step.min", v), refused("step.max", v), refused("abs.tol", v), "\n")
cat("eps", sprintf("%.17g", .Machine$double.eps), "\n")
# the order: each pair of out-of-range values, which is named
bad <- list(abs.tol = -1, rel.tol = -1, x.tol = -1, xf.tol = -1, step.min = -1, step.max = -1, sing.tol = -1, scale.init = Inf, diff.g = -1)
for (a in names(bad)) for (b in names(bad)) if (a < b) {
  ctl <- bad[c(a, b)]
  cat("pair", a, b, ":", nlminb(c(0.5, 0.5), f, control = ctl)$message, "\n")
}
# the format of the value
for (v in c(0.123456789, 1.5e-7, 123456789, -2.5, 1e-5, 1e5, 1e15, 1e16, 100000, 1234567, 0.0001, 3)) {
  ctl <- list(diff.g = v + 1)
  cat("fmt", sprintf("%.17g", v + 1), ":", nlminb(c(0.5, 0.5), f, control = ctl)$message, "\n")
  ctl <- list(x.tol = -v)
  cat("fmt", sprintf("%.17g", -v), ":", nlminb(c(0.5, 0.5), f, control = ctl)$message, "\n")
}
# against the other checks
show <- function(lab, expr) { r <- tryCatch(expr, error = function(e) list(message = paste("ERROR", conditionMessage(e)))); cat(lab, ":", r$message, "par", r$par, "obj", r$objective, "\n") }
show("NA start", nlminb(c(NA, 0.5), f, control = list(diff.g = 2)))
show("lower>upper", nlminb(c(0.5, 0.5), f, lower = 2, upper = 1, control = list(diff.g = 2)))
show("scale<0", nlminb(c(0.5, 0.5), f, scale = -1, control = list(diff.g = 2)))
show("Inf objective", nlminb(c(0.5, 0.5), function(x) Inf, control = list(diff.g = 2)))
show("empty", nlminb(numeric(0), function(x) 1, control = list(diff.g = 2)))
show("one par", nlminb(3, function(x) (x - 1)^2, lower = 0, upper = 2, control = list(x.tol = 2)))
