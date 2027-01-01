# watch1523g: metarate (REML ends at 0), nlm (stops far from the minimum, or stops with an error), metabias by Thompson with PM
suppressMessages(library(metafor)); suppressMessages(library(meta)); options(digits = 10)
e <- c(60, 6, 0, 2, 0, 5, 7, 0, 0, 0); t <- c(51, 330, 85, 370, 17, 470, 350, 90, 140, 390)
m0 <- metarate(e, t, method = "Inverse", sm = "IR"); cat("metarate default: tau2", m0$tau2, "random", m0$TE.random, "\n")
yi <- m0$TE; si <- m0$seTE
for (a in c(1, 0.5, 0.1)) { f <- try(rma(yi, sei = si, method = "REML", control = list(stepadj = a, maxiter = 10000)), silent = TRUE)
  if (inherits(f, "try-error")) cat("rma stepadj", a, "error\n") else cat("rma stepadj", a, "tau2", f$tau2, "b", f$beta[1], "ll", as.numeric(logLik(f)), "\n") }
for (q in c(1.856533e-05, 0)) { f <- rma(yi, sei = si, method = "REML", tau2 = q); cat("fixed tau2", q, "ll", as.numeric(logLik(f)), "\n") }
f1 <- function(p) exp(1.8 * (p[1] - 1.74)) - 1.8 * p[1] + exp(3.94 * (p[2] + 1.79)) - 3.94 * p[2] + exp(1.81 * (p[3] + 1.31)) - 1.81 * p[3]
r <- nlm(f1, c(-0.03, 0.68, 0.69)); cat("nlm 1:", r$estimate, "min", r$minimum, "code", r$code, "iter", r$iterations, "grad", r$gradient, "\n")
cat("  value at (1.74, -1.79, -1.31):", f1(c(1.74, -1.79, -1.31)), "\n")
f2 <- function(p) exp(1.5 * (p[1] + 1.94)) - 1.5 * p[1] + exp(1.98 * (p[2] + 0.8)) - 1.98 * p[2]
r2 <- try(nlm(f2, c(0.79, 0.14)), silent = TRUE); if (inherits(r2, "try-error")) cat("nlm 2: error", conditionMessage(attr(r2, "condition")), "\n") else cat("nlm 2:", r2$estimate, r2$minimum, r2$code, "\n")
mm <- metamean(c(130, 17, 89), c(200, 47, 45), c(12, 11, 8), sm = "MRAW", method.tau = "PM")
b <- try(metabias(mm, method.bias = "Thompson", k.min = 3), silent = TRUE); if (inherits(b, "try-error")) cat("Thompson, default: error", conditionMessage(attr(b, "condition")), "\n") else cat("Thompson, default:", b$statistic, b$p.value, "\n")
