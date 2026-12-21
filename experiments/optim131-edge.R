# 1.31.0 edge cases (2026-12-01, session 52): the same scaled and shifted problems in R as in rStats.js's probes, to
# tell R's own limits from rStats.js's: nlm, nlminb, mle (stats4) and getInitial on scaled data.
library(jsonlite); suppressPackageStartupMessages(library(stats4))
out <- list()
tr <- function(expr) tryCatch(expr, error = function(e) list(error = conditionMessage(e)), warning = function(w) list(warning = conditionMessage(w)))
q2 <- function(c, s) function(x) s * ((x[1] - c)^2 / c^2 + (x[2] + 2 * c)^2 / c^2)
for (c in c(1, 1e8, 1e-8, 1e100, 1e-100)) for (s in c(1, 1e300, 1e-300)) {
  k <- paste0("c", c, "_s", s)
  out$nlm[[k]] <- tr({ r <- nlm(q2(c, s), c(0, 0)); list(est = r$estimate, code = r$code, it = r$iterations) })
  out$nlmTyp[[k]] <- tr({ r <- nlm(q2(c, s), c(0, 0), typsize = c(c, c), fscale = s); list(est = r$estimate, code = r$code) })
  out$nlminb[[k]] <- tr({ r <- nlminb(c(0, 0), q2(c, s)); list(par = r$par, conv = r$convergence, msg = r$message) })
  out$nlminbScale[[k]] <- tr({ r <- nlminb(c(0, 0), q2(c, s), scale = 1 / c); list(par = r$par, conv = r$convergence, msg = r$message) })
}
out$nlmShift <- tr({ r <- nlm(function(x) (x - 1e8 - 1)^2, 1e8); list(est = r$estimate - 1e8, code = r$code) })
out$nlminbShift <- tr({ r <- nlminb(1e8, function(x) (x - 1e8 - 1)^2); list(par = r$par - 1e8, conv = r$convergence) })
base <- c(4.1, 5.3, 3.8, 6.0, 5.1, 4.7, 5.6, 4.4, 5.0, 4.9)
for (c in c(1, 1e8, 1e-8, 1e100, 1e-100)) {
  xs <- base * c
  nll <- function(m, s) -sum(dnorm(xs, m, s, log = TRUE))
  out$mle[[paste0("c", c)]] <- tr({ f <- mle(nll, start = list(m = 5 * c, s = c), method = "L-BFGS-B", lower = c(-Inf, 1e-3 * c)); list(coef = unname(coef(f)) / c, se = unname(sqrt(diag(vcov(f)))) / c) })
  out$mlePs[[paste0("c", c)]] <- tr({ f <- mle(nll, start = list(m = 5 * c, s = c), method = "L-BFGS-B", lower = c(-Inf, 1e-3 * c), control = list(parscale = c(c, c))); list(coef = unname(coef(f)) / c, se = unname(sqrt(diag(vcov(f)))) / c) })
}
x <- 0.5 + (0:14) * 9.5 / 14
noise <- c(0.1, -0.2, 0.05, 0.12, -0.08, 0.03, -0.15, 0.2, -0.05, 0.07, -0.1, 0.02, 0.09, -0.04, 0.06)
ly <- 10 / (1 + exp((5 - x) / 1.2)) + noise
my <- 12 * x / (2.5 + x) + noise
for (cc in list(c(1, 1), c(1e8, 1), c(1, 1e8), c(1e-8, 1e-8), c(1e100, 1e-100), c(1e300, 1), c(1, 1e300), c(1, 1e-300))) {
  k <- paste0("cx", cc[1], "_cy", cc[2])
  d <- data.frame(x = x * cc[1], y = ly * cc[2])
  out$logis[[k]] <- tr({ p <- getInitial(y ~ SSlogis(x, Asym, xmid, scal), data = d); as.list(p / c(cc[2], cc[1], cc[1])) })
  d2 <- data.frame(x = x * cc[1], y = my * cc[2])
  out$micmen[[k]] <- tr({ p <- getInitial(y ~ SSmicmen(x, Vm, K), data = d2); as.list(p / c(cc[2], cc[1])) })
}
out$logisShift <- tr({ p <- getInitial(y ~ SSlogis(x, Asym, xmid, scal), data = data.frame(x = x + 1e8, y = ly)); list(Asym = p[[1]], xmid = p[[2]] - 1e8, scal = p[[3]]) })
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), na = "string"), "\n")
