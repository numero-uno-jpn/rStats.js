# given#2400000243 and #2400000291p, reduced: metagen and trimfill stop
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 10), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
reml <- function(y, v) { ll <- function(t) { w <- 1 / (v + t); m <- sum(w * y) / sum(w); -0.5 * (sum(log(v + t)) + log(sum(w)) + sum(w * (y - m)^2)) }
  g <- seq(0, 5 * var(y), length.out = 2001); i <- which.max(sapply(g, ll)); t <- optimize(ll, g[c(max(1, i - 1), min(2001, i + 1))], maximum = TRUE, tol = 1e-13)$maximum; if (ll(0) >= ll(t)) t <- 0
  w <- 1 / (v + t); c(est = sum(w * y) / sum(w), se = sqrt(1 / sum(w)), tau2 = t) }
r <- function(f) c(est = f$TE.random, se = f$seTE.random, tau2 = f$tau2)
a <- data.frame(y = c(0.65, 0.74, 1.1, 0.82, 0.81, 0.35), v = c(0.19, 0.3, 0.13, 0.37, 0.41, 0.023))
T("metagen", r(meta::metagen(a$y, sqrt(a$v))))
T("metagen, stepadj 0.5", r(meta::metagen(a$y, sqrt(a$v), control = list(stepadj = 0.5, maxiter = 10000, threshold = 1e-12))))
T("the REML likelihood written out", reml(a$y, a$v))
b <- data.frame(y = c(-2.3, -0.34, 0.43, -0.91, -0.81, -0.81, -0.69, -0.51, -0.22), v = c(0.22, 0.91, 0.4, 1.2, 0.6, 1.2, 0.88, 1, 1))
T("metagen b", r(meta::metagen(b$y, sqrt(b$v))))
T("trim and fill of b", { t <- meta::trimfill(meta::metagen(b$y, sqrt(b$v))); c(k0 = t$k0, r(t)) })
T("trim and fill of b, DerSimonian-Laird", { t <- meta::trimfill(meta::metagen(b$y, sqrt(b$v), method.tau = "DL")); c(k0 = t$k0, r(t)) })
T("trim and fill of b, stepadj 0.5", { t <- meta::trimfill(meta::metagen(b$y, sqrt(b$v), control = list(stepadj = 0.5, maxiter = 10000))); c(k0 = t$k0, r(t)) })
f <- metafor::trimfill(metafor::rma(b$y, b$v, method = "EE"))
T("metafor, common effect: k0, then REML of the filled data", c(k0 = f$k0, reml(as.vector(f$yi), as.vector(f$vi))))
