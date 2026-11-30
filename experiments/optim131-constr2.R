# 1.31.0 experiment 5: constrOptim, the interior optimum (a feasible start), the barrier at the optimum, outer.eps meaning.
suppressPackageStartupMessages(library(jsonlite))
cc <- function(r) { r$par <- as.vector(r$par); r$counts <- as.vector(r$counts); if (is.null(r$message)) r$message <- "NULL"; r }
ui <- rbind(c(1, 0), c(0, 1), c(-1, -1)); ci <- c(0, 0, -1)
f <- function(x) sum((x - c(0.2, 0.3))^2)
g <- function(x) 2 * (x - c(0.2, 0.3))
out <- list()
out$interior_nm <- cc(constrOptim(c(0.3, 0.3), f, NULL, ui = ui, ci = ci))
out$interior_bfgs <- cc(constrOptim(c(0.3, 0.3), f, g, ui = ui, ci = ci))
out$boundary_bfgs <- cc(constrOptim(c(0.3, 0.3), function(x) sum((x - c(2, 2))^2), function(x) 2 * (x - c(2, 2)), ui = ui, ci = ci))
# the number of outer iterations, the convergence rule: record the value and barrier by outer.iterations = 1..6
out$by_outer <- lapply(1:6, function(k) cc(constrOptim(c(0.3, 0.3), function(x) sum((x - c(2, 2))^2), function(x) 2 * (x - c(2, 2)), ui = ui, ci = ci, outer.iterations = k)))
# the barrier at the start of one outer step is checked by hand: mu * sum(ci_theta * log(ui theta - ci) - ui theta)
theta <- c(0.3, 0.3)
out$hand <- list(barrier_at_start = 1e-4 * sum((ui %*% theta - ci) * log(ui %*% theta - ci)))
r <- constrOptim(c(0.3, 0.3), function(x) sum((x - c(2, 2))^2), function(x) 2 * (x - c(2, 2)), ui = ui, ci = ci)
th <- r$par
out$hand$barrier_at_opt_formula_a <- 1e-4 * sum((ui %*% th - ci) * log(ui %*% th - ci))
out$hand$barrier_at_opt_formula_b <- -1e-4 * sum(log(ui %*% th - ci))
out$hand$reported <- r$barrier.value
# the objective seen by optim: a record of the values fn takes at the first calls with a trace of the barrier term
tr <- list()
ff <- function(x) { tr[[length(tr) + 1]] <<- x; sum((x - c(2, 2))^2) }
r2 <- constrOptim(c(0.3, 0.3), ff, NULL, ui = ui, ci = ci, outer.iterations = 1)
out$trace_first <- tr[1:6]
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
