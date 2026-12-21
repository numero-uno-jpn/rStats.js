# 1.31.0 experiment 6: constrOptim barrier.value, a design where sum(ui theta) is not 0 (experiment 5 had it 0), and the
# outer stopping rule (outer.eps) probed by outer.iterations = 1..n and by outer.eps.
suppressPackageStartupMessages(library(jsonlite))
ui <- rbind(c(-1, 0), c(0, -1)); ci <- c(-1, -1)
f <- function(x) sum((x - c(0.2, 0.3))^2)
g <- function(x) 2 * (x - c(0.2, 0.3))
out <- list()
r <- constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci)
th <- as.vector(r$par); s <- as.vector(ui %*% th - ci)
out$interior <- list(par = th, value = r$value, barrier = r$barrier.value, outer = r$outer.iterations, counts = r$counts,
  a = -1e-4 * sum(s * log(s)), b = -1e-4 * (sum(s * log(s)) - sum(ui %*% th)), c = -1e-4 * sum(log(s)), sum_uitheta = sum(ui %*% th))
# a boundary optimum with sum(ui theta) != 0
ui2 <- rbind(c(-1, 0), c(0, -1)); ci2 <- c(-1, -1)
r <- constrOptim(c(0.5, 0.5), function(x) sum((x - 3)^2), function(x) 2 * (x - 3), ui = ui2, ci = ci2)
th <- as.vector(r$par); s <- as.vector(ui2 %*% th - ci2)
out$boundary <- list(par = th, value = r$value, barrier = r$barrier.value, a = -1e-4 * sum(s * log(s)), b = -1e-4 * (sum(s * log(s)) - sum(ui2 %*% th)), s = s, sum_uitheta = sum(ui2 %*% th))
# mu 1e-2 to make terms visible
r <- constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci, mu = 1e-2)
th <- as.vector(r$par); s <- as.vector(ui %*% th - ci)
out$mu <- list(par = th, value = r$value, barrier = r$barrier.value, a = -1e-2 * sum(s * log(s)), b = -1e-2 * (sum(s * log(s)) - sum(ui %*% th)))
# objective totals by outer.iterations and by outer.eps
out$by_outer <- lapply(1:7, function(k) { z <- constrOptim(c(0.5, 0.5), function(x) sum((x - 3)^2), function(x) 2 * (x - 3), ui = ui2, ci = ci2, outer.iterations = k); list(k = k, conv = z$convergence, outer = z$outer.iterations, total = z$value + z$barrier.value, value = z$value, barrier = z$barrier.value, par = as.vector(z$par), counts = as.vector(z$counts)) })
out$by_eps <- lapply(c(1, 1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-9, 1e-12), function(e) { z <- constrOptim(c(0.5, 0.5), function(x) sum((x - 3)^2), function(x) 2 * (x - 3), ui = ui2, ci = ci2, outer.eps = e); list(eps = e, conv = z$convergence, outer = z$outer.iterations, value = z$value, barrier = z$barrier.value, par = as.vector(z$par)) })
# negative or non-finite outer.eps; outer.iterations 0
cap <- function(expr) tryCatch(expr, error = function(e) list(error = conditionMessage(e)))
out$eps_neg <- cap(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci, outer.eps = -1)$convergence)
out$outer0 <- cap(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci, outer.iterations = 0))
out$mu_zero <- cap(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci, mu = 0)$value)
out$mu_neg <- cap(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = ci, mu = -1e-4)$value)
out$control_maxit <- cap({ z <- constrOptim(c(0.5, 0.5), function(x) sum((x - 3)^2), function(x) 2 * (x - 3), ui = ui2, ci = ci2, control = list(maxit = 2)); list(conv = z$convergence, outer = z$outer.iterations, par = as.vector(z$par), counts = as.vector(z$counts)) })
out$ci_short <- cap(as.vector(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = c(-1))$par))
out$ci_long <- cap(as.vector(constrOptim(c(0.5, 0.5), f, g, ui = ui, ci = c(-1, -1, -1))$par))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
