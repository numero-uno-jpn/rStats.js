# The new kinds of watch1523f: ICC, splinefun(monoH.FC), ls_means far from the origin, confint of rma.mv
m <- matrix(c(2, 5, 3, 4, 6, 4, 7, 8, 7, 6, 6, 6, 2, 2, 2, 2, 8, 6, 5, 6, 7, 4, 2, 6), nrow = 6, byrow = TRUE)
for (l in c(TRUE, FALSE)) { r <- psych::ICC(m, alpha = 0.1, lmer = l)$results; cat("lmer", l, "ICC", format(r$ICC, digits = 8), "| F", format(r$F, digits = 8), "\n") }
long <- data.frame(y = as.vector(m), s = factor(rep(1:6, 4)), j = factor(rep(1:4, each = 6))); print(anova(lm(y ~ s + j, data = long)), digits = 10)
f <- lme4::lmer(y ~ 1 + (1 | s) + (1 | j), data = long); print(as.data.frame(lme4::VarCorr(f))[, c("grp", "vcov")], digits = 10)
x <- c(0.12, 1.65, 3.04, 4.13, 6.27); y <- c(0.02, 1.93, 2.21, 2.26, 5.09)
g <- splinefun(x, y, method = "monoH.FC"); cat("slopes", format(g(x, deriv = 1), digits = 12), "\n")
d <- data.frame(x1 = c(1000000.83, 1000000.66, 1000000.71, 1000000.54, 1000000.99), g = factor(c("yes", "no", "yes", "yes", "yes")), h = factor(c("B", "B", "A", "B", "A")), id = c("s11", "s11", "s12", "s12", "s12"), y = c(37, 37, 37, 37, 38))
for (o in c(0, 1e6)) { e <- transform(d, x1 = x1 - o); f <- suppressWarnings(suppressMessages(lmerTest::lmer(y ~ x1 + g + h + (1 | id), data = e))); t <- as.data.frame(lmerTest::ls_means(f)); cat("origin", o, rownames(t), format(t$Estimate, digits = 10), "\n") }
e <- data.frame(yi = c(0.687, 0.951, 0.096, 0.334, 0.414, -0.233, 0.494, 0.834, 0.351, 0.681, 0.515, -0.128, 0.164, 0.533, 0.298, 0.698), vi = c(0.047, 0.047, 0.036, 0.041, 0.044, 0.039, 0.041, 0.036, 0.036, 0.036, 0.03, 0.039, 0.03, 0.044, 0.036, 0.041), study = rep(paste0("s", 1:8), each = 2), arm = rep(c("a", "b"), 8))
f <- metafor::rma.mv(yi, vi, random = ~ arm | study, struct = "HCS", data = e); cat("tau2", format(f$tau2, digits = 10), "rho", f$rho, "ll", format(as.numeric(logLik(f)), digits = 12), "\n"); print(confint(f, tau2 = 2))
for (t2 in c(0.5, 0.5349834499941581, 0.55)) { h <- metafor::rma.mv(yi, vi, random = ~ arm | study, struct = "HCS", data = e, tau2 = c(NA, t2)); cat("tau2.2 at", t2, "2 * drop", format(2 * (as.numeric(logLik(f)) - as.numeric(logLik(h))), digits = 10), "against", format(qchisq(0.95, 1), digits = 10), "\n") }
