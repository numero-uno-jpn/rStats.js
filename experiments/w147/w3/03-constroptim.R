# UNRESOLVED-num-9, -11, -12: constrOptim's counts (the help page: "the sum of all optim()$counts") and its stops with
# code 11 ("Objective function increased/decreased at outer iteration i"). Public calls only: each problem with
# outer.iterations 1, 2, ... (ran out: every inner run made), then the default, with the components printed.
fr <- function(x) 100 * (x[2] - x[1] * x[1])^2 + (1 - x[1])^2
grr <- function(x) c(-400 * x[1] * (x[2] - x[1] * x[1]) - 2 * (1 - x[1]), 200 * (x[2] - x[1] * x[1]))
q2 <- function(x) sum((x - c(1, 2))^2)
gq2 <- function(x) 2 * (x - c(1, 2))
show <- function(lab, r) cat(lab, "| counts", r$counts, "| outer", r$outer.iterations, "| conv", r$convergence, "|",
  if (is.null(r$message)) "NULL" else r$message, "| value", sprintf("%.17g", r$value), "| barrier", sprintf("%.17g", r$barrier.value),
  "| par", sprintf("%.17g", r$par), "\n")
run <- function(lab, ...) {
  r <- tryCatch(constrOptim(...), error = function(e) e)
  if (inherits(r, "error")) cat(lab, "| ERROR", conditionMessage(r), "\n") else show(lab, r)
}
ui1 <- rbind(c(-1, 0), c(1, -1)); ci1 <- c(-0.9, 0.1)
for (oi in c(1:12, 100)) run(sprintf("A rosen BFGS oi=%d", oi), c(.5, 0), fr, grr, ui = ui1, ci = ci1, outer.iterations = oi)
for (oi in c(1:6, 100)) run(sprintf("B rosen NM oi=%d", oi), c(.5, 0), fr, NULL, ui = ui1, ci = ci1, outer.iterations = oi)
ui2 <- rbind(c(-1, 0), c(0, -1)); ci2 <- c(-0.9, -1.5)
for (oi in c(1:8, 100)) run(sprintf("C q2 NM oi=%d", oi), c(0, 0), q2, NULL, ui = ui2, ci = ci2, outer.iterations = oi)
# an interior minimum (the first outer iteration's change is already small)
ui3 <- rbind(c(-1, 0), c(0, -1)); ci3 <- c(-5, -5)
for (oi in c(1:4, 100)) run(sprintf("D q2 interior BFGS oi=%d", oi), c(0, 0), q2, gq2, ui = ui3, ci = ci3, outer.iterations = oi)
# no step: maxit 0, NM and BFGS
for (oi in c(1:3, 100)) run(sprintf("E q2 NM maxit0 oi=%d", oi), c(0, 0), q2, NULL, ui = ui2, ci = ci2, outer.iterations = oi, control = list(maxit = 0))
for (oi in c(1:3, 100)) run(sprintf("F q2 BFGS maxit0 oi=%d", oi), c(0, 0), q2, gq2, ui = ui2, ci = ci2, outer.iterations = oi, control = list(maxit = 0))
# mu 0 and mu < 0; maximisation
for (mu in c(0, -1, -1e-4)) for (oi in c(1:5, 100)) run(sprintf("G q2 NM mu=%g oi=%d", mu, oi), c(0, 0), q2, NULL, ui = ui2, ci = ci2, mu = mu, outer.iterations = oi)
nq2 <- function(x) -q2(x)
for (mu in c(1e-4, -1)) for (oi in c(1:5, 100)) run(sprintf("H -q2 max NM mu=%g oi=%d", mu, oi), c(0, 0), nq2, NULL, ui = ui2, ci = ci2, mu = mu, outer.iterations = oi, control = list(fnscale = -1))
# outer.eps 0 and negative
for (oe in c(0, -1)) for (oi in c(1:4, 100)) run(sprintf("I q2 NM eps=%g oi=%d", oe, oi), c(0, 0), q2, NULL, ui = ui2, ci = ci2, outer.eps = oe, outer.iterations = oi)
