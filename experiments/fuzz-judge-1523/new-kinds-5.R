# metabias(Thompson) after an ML fit, and regtest's rank check with a small predictor (1 / n)
e1 <- c(72, 6, 64, 37, 33); t1 <- c(640, 39, 270, 210, 170)
yi <- e1 / t1; sei <- sqrt(e1) / t1
show <- function(k) { r <- suppressWarnings(metafor::rma(yi, sei = sei, mods = ~sei, method = "ML", test = "t", control = k)); cat(format(c(r$tau2, r$zval[2], r$pval[2]), digits = 15), "ll", format(as.numeric(logLik(r)), digits = 15), "\n") }
show(list()); show(list(threshold = 1e-12, tol = 1e-12, maxiter = 10000, tau2.max = 1e10)); for (s in c(1e-5, 1e-4, 1e-3, 1e-2)) { cat("tau2.init", s, ""); show(list(tau2.init = s, threshold = 1e-12, maxiter = 10000)) }
f <- meta::metarate(e1, t1, method = "Inverse", sm = "IR", method.tau = "ML"); b <- meta::metabias(f, method.bias = "Thompson", k.min = 3); cat("meta", format(c(b$statistic[[1]], b$p.value[[1]]), digits = 15), "\n")
n <- c(1500, 1200, 1700); m <- c(54, 48, 50); s <- c(8.7, 13, 8.4)
for (u in c(1, 2, 5, 10, 100)) { r <- try(metafor::regtest(m, vi = s^2 / n, model = "rma", predictor = "ninv", ni = n / u), silent = TRUE); cat("n /", u, if (inherits(r, "try-error")) conditionMessage(attr(r, "condition")) else format(c(r$zval, r$pval), digits = 12), "\n") }
