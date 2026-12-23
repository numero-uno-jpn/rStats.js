# Issue 15, last round: R123 (QE of a fit without an intercept), R116 (the thresholds over the data), and the manual pages of R105, R112
suppressPackageStartupMessages({ library(metafor); library(ordinal); library(e1071); library(pROC) })
cat("## R123\n"); y <- rep(.5, 4); x <- 1:4; v <- rep(.1, 4); f <- lm(y ~ 0 + x, weights = 1 / v)
r <- rma(y, v, mods = cbind(x), intercept = FALSE, method = "EE"); cat("metafor", as.character(packageVersion("metafor")), "beta", c(r$beta), "QE", r$QE, "| lm beta", coef(f), "weighted residual sum", sum(resid(f)^2 / v), "| by hand", sum((y - x * c(r$beta))^2 / v), "\n")
y2 <- y + c(0, 0, 0, 1e-6); r <- rma(y2, v, mods = cbind(x), intercept = FALSE, method = "EE"); cat("one estimate changed by 1e-6: beta", c(r$beta), "QE", r$QE, "\n")
cat("## R116\n"); set.seed(5); n <- 240; z <- round(rnorm(n), 2); d <- data.frame(y = cut(.5 * z + rlogis(n), c(-Inf, -.5, .7, 1.8, Inf), ordered_result = TRUE), z, zm = z - 50)
a <- clm(y ~ 1, nominal = ~ z, data = d); b <- suppressWarnings(clm(y ~ 1, nominal = ~ zm, data = d))
for (q in list(list(a, d$z), list(b, d$zm))) { k <- matrix(coef(q[[1]]), 3); t <- k[, 1] + outer(k[, 2], q[[2]]); cat("logLik", c(logLik(q[[1]])), "code", q[[1]]$convergence$code, "| thresholds at 0:", k[, 1], "| smallest step over the data:", min(apply(t, 2, diff)), "\n") }
cat("## manual\n"); options(pager = "cat", help_type = "text"); print(help("naiveBayes", package = "e1071", help_type = "text")); print(help("roc.test", package = "pROC", help_type = "text"))
