# Issue #579: the report candidates against R itself, run on x86_64 R 4.6.2 and on R-devel (oracle/Dockerfile.rdevel),
# to see which are still there before they are reported (log: experiments/issue579-log.md)
suppressPackageStartupMessages(library(jsonlite))
out <- list(version = c(R.version.string, R.version[["svn rev"]]))
tryv <- function(expr) tryCatch(withCallingHandlers(expr, warning = function(w) invokeRestart("muffleWarning")),
                                 error = function(e) paste("error:", conditionMessage(e)))
ci <- function(t) c(t$conf.int, attr(t$conf.int, "conf.level"))
# R010 ansari.test: the exact branch with ties; separated samples
out$R010_ties <- tryv(ci(ansari.test(c(1, 2, 3, 4), c(1, 2, 3, 5), conf.int = TRUE)))
out$R010_sep <- tryv(ci(ansari.test(c(1, 2, 3), c(-1, -2, -4), conf.int = TRUE)))
# R018 wilcox.test: the conditional exact interval
x <- c(1.83, 0.50, 1.62, 2.48, 1.68, 1.88, 1.55, 3.06, 1.30)
out$R018_one <- tryv(ci(wilcox.test(x, mu = 0.5, conf.int = TRUE)))
out$R018_ties <- tryv(ci(wilcox.test(c(1, 2, 2, 3), conf.int = TRUE)))
out$R018_two <- tryv(ci(wilcox.test(c(1, 2, 3), c(3, 4, 5), conf.int = TRUE, alternative = "greater", conf.level = 0.92)))
# R021 glm.fit: a step that raises the deviance (binomial, weights 1000)
xg <- 1:6; yg <- c(0, 0, 1, 0, 1, 1)
f <- tryv(glm(yg ~ xg, family = binomial, weights = rep(1000, 6)))
out$R021 <- if (is.character(f)) f else c(coef(f), deviance = f$deviance, converged = f$converged, iter = f$iter)
out$R021_w1 <- { f1 <- glm(yg ~ xg, family = binomial); c(coef(f1), deviance = 1000 * f1$deviance) }
# R022 the gaussian AIC with a row of weight 0 (fixed in R-devel, PR#16008)
yw <- c(1, 3, 2, 7); xw <- c(1, 2, 3, 4)
out$R022 <- c(AIC(glm(yw ~ xw, weights = c(1, 1, 1, 0))), AIC(glm(yw[1:3] ~ xw[1:3])))
# R023 deviance residuals without residual df, for a fit that has not converged
fz <- tryv(glm(cbind(c(0, 1), c(1, 0)) ~ c(1, 2), family = binomial, control = list(maxit = 2)))
out$R023 <- if (is.character(fz)) fz else c(deviance = fz$deviance, converged = fz$converged, res = unname(residuals(fz, "deviance")))
# R024 optim CG on a quadratic
fq <- function(p) (p[1] - 1)^2 + 2 * (p[2] - 2)^2 + 3 * (p[3] - 3)^2
gq <- function(p) c(2 * (p[1] - 1), 4 * (p[2] - 2), 6 * (p[3] - 3))
o <- optim(c(0, 0, 0), fq, gq, method = "CG")
out$R024 <- c(value = o$value, o$counts, convergence = o$convergence)
# R027 qbinom with a deep log p (0 is right: log F(0) = -1005.03)
out$R027 <- sapply(c(-1e4, -1e6, -1e8, -1e10), function(lp) tryv(qbinom(lp, 1e5, 0.01, log.p = TRUE)))
# R028 qhyper near 1 (617 is right)
out$R028 <- c(qhyper(1 - 1e-15, 1e4, 1e5, 5000), phyper(617, 1e4, 1e5, 5000, lower.tail = FALSE))
# R031 merge on two keys: keys that differ but paste to the same text, and NA against "NA"
a <- data.frame(k1 = "x\r", k2 = "y", v = 1); b <- data.frame(k1 = "x", k2 = "\ry", w = 2)
out$R031_cr <- nrow(merge(a, b, by = c("k1", "k2")))
a2 <- data.frame(k1 = NA_character_, k2 = "1", v = 1); b2 <- data.frame(k1 = "NA", k2 = "1", w = 2)
out$R031_na <- nrow(merge(a2, b2, by = c("k1", "k2")))
# R032 quade.test with a missing value against the same data without that block
y <- rbind(c(10, 12, 15), c(11, 14, 16), c(12, NA, 17), c(13, 15, 18), c(14, 16, 20))
q1 <- quade.test(y); q2 <- quade.test(y[-3, ])
out$R032 <- c(q1$statistic, q1$parameter, q1$p.value, q2$statistic, q2$parameter, q2$p.value)
# R036 pbeta left of the support with a shape 0
out$R036 <- c(pbeta(-1, 0, 2), pbeta(-1, 0, 0), pbeta(-1, 2, 0))
# R037 integrate over reversed infinite ranges (-0.5, -(1 - pnorm(1)), 0 for (Inf, Inf), -1 for (Inf, -Inf))
out$R037 <- sapply(list(c(0, -Inf), c(Inf, 1), c(Inf, -Inf), c(Inf, Inf)), function(r) tryv(integrate(dnorm, r[1], r[2])$value))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
