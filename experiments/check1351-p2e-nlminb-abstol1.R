# 1.35.1 P2e: nlminb where the objective at the start is already at or below abs.tol (fuzz1351-numerics-nlm#1760:
# R stays at the start with a converged message); public calls only
f <- function(x) sum((x - 1) * (x - 1))
show <- function(lab, r) cat(lab, ": par", sprintf("%.17g", r$par), "obj", sprintf("%.17g", r$objective), "conv", r$convergence, "iter", r$iterations, "evals", r$evaluations, "msg", r$message, "\n")
show("1d f0 0.25 abs 1", nlminb(0.5, f, control = list(abs.tol = 1)))
show("1d f0 0.25 abs 0.25", nlminb(0.5, f, control = list(abs.tol = 0.25)))
show("1d f0 0.25 abs 0.2", nlminb(0.5, f, control = list(abs.tol = 0.2)))
show("2d f0 0.5 abs 1", nlminb(c(0.5, 0.5), f, control = list(abs.tol = 1)))
show("1d bound abs 1", nlminb(0.5, f, lower = 0.5, upper = 2, control = list(abs.tol = 1)))
show("1d tiny abs 1e-10", nlminb(0.5, function(x) 1e-300 * f(x), control = list(abs.tol = 1e-10)))
show("1d tiny abs 1e-10 grad", nlminb(0.5, function(x) 1e-300 * f(x), function(x) 2e-300 * (x - 1), control = list(abs.tol = 1e-10)))
show("1d f0 0.25 abs 0.1", nlminb(0.5, f, control = list(abs.tol = 0.1)))
show("1d f0 0.25 abs 0.05", nlminb(0.5, f, control = list(abs.tol = 0.05)))
# the same tiny objective without abs.tol, and at other scales
show("1d tiny no abs", nlminb(0.5, function(x) 1e-300 * f(x)))
show("1d 1e-100 no abs", nlminb(0.5, function(x) 1e-100 * f(x)))
show("1d 1e-20 no abs", nlminb(0.5, function(x) 1e-20 * f(x)))
show("2d tiny no abs", nlminb(c(0.5, 3), function(x) 1e-300 * f(x)))
