# ICC's REML fit from other starts, the monotone spline between its knots, and ls_means of a small lmer fit
m <- matrix(c(2, 5, 3, 4, 6, 4, 7, 8, 7, 6, 6, 6, 2, 2, 2, 2, 8, 6, 5, 6, 7, 4, 2, 6), nrow = 6, byrow = TRUE)
long <- data.frame(y = as.vector(m), s = factor(rep(1:6, 4)), j = factor(rep(1:4, each = 6)))
say <- function(f) cat("REML criterion", format(lme4::REMLcrit(f), digits = 12), "variances", format(as.data.frame(lme4::VarCorr(f))[, "vcov"], digits = 8), "\n")
q <- function(e) suppressWarnings(suppressMessages(e))
say(q(lme4::lmer(y ~ 1 + (1 | s) + (1 | j), data = long)))
say(q(lme4::lmer(y ~ 1 + (1 | s) + (1 | j), data = long, control = lme4::lmerControl(optimizer = "bobyqa"))))
say(q(lme4::lmer(y ~ 1 + (1 | s) + (1 | j), data = long, start = c(1.2, 0.15))))
g <- splinefun(c(0.12, 1.65, 3.04, 4.13, 6.27), c(0.02, 1.93, 2.21, 2.26, 5.09), method = "monoH.FC")
z <- seq(1.65, 3.04, length.out = 2001); cat("least slope on the second interval", format(min(g(z, deriv = 1)), digits = 8), "largest value", format(max(g(z)), digits = 10), "at", z[which.max(g(z))], "value at 3.04", format(g(3.04), digits = 10), "\n")
d <- data.frame(x1 = c(0.83, 0.66, 0.71, 0.54, 0.99), g = factor(c("yes", "no", "yes", "yes", "yes")), h = factor(c("B", "B", "A", "B", "A")), id = c("s11", "s11", "s12", "s12", "s12"), y = c(37, 37, 37, 37, 38))
for (o in c(0, 1e6)) { e <- transform(d, x1 = x1 + o); f <- q(lmerTest::lmer(y ~ x1 + g + h + (1 | id), data = e, control = lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5)))); cat("origin", o, "fixef", format(lme4::fixef(f), digits = 10), "theta", format(lme4::getME(f, "theta"), digits = 6), ""); say(f) }
for (t in c(0, 0.5, 1, 2, 5)) { k <- q(lme4::lmer(y ~ x1 + g + h + (1 | id), data = d, start = t, control = lme4::lmerControl(optimizer = "bobyqa"))); cat("start", t, "theta", lme4::getME(k, "theta"), ""); say(k) }
