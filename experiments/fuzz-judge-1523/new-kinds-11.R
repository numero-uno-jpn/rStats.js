# The new kinds of watch1523i: lmerTest::step on tiny or nearly saturated responses in other units, ref_grid on few rows
suppressPackageStartupMessages({library(lmerTest); library(emmeans)})
options(width = 200)
ctl <- lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))
steps <- function(name, d, times) for (k in times) {
  d$y2 <- d$y * k; assign("d", d, globalenv())
  t <- tryCatch({ f <- suppressWarnings(suppressMessages(lmerTest::lmer(y2 ~ x1 + g + h + (1 | id), data = d, control = ctl))); cat("==", name, "times", k, "sigma", sigma(f), "theta", lme4::getME(f, "theta"), "\n"); suppressWarnings(lmerTest::step(f, reduce.random = FALSE)$fixed) }, error = function(e) e$message)
  if (is.character(t)) cat(t, "\n") else print(as.data.frame(t)[, c("Eliminated", "NumDF", "DenDF", "F value", "Pr(>F)")], digits = 8)
}
steps("193", data.frame(x1 = c(3.5, 44, 18, 26, 4.7, 19), g = c("yes", "yes", "yes", "yes", "no", "no"), h = c("B", "B", "B", "B", "B", "A"),
  id = c("s11", "s11", "s11", "s12", "s13", "s15"), y = c(3.1e-10, 4.8e-10, 2.8e-10, 2.3e-10, -7.1e-10, -2.7e-10)), c(1, 1e10))
steps("1141", data.frame(x1 = c(1.1, -1.3, 0.07, 0.89, -0.06), g = c("control", "low", "low", "low", "low"), h = c("placebo", "drug", "drug", "placebo", "drug"),
  id = c("s10", "s14", "s15", "s15", "s15"), y = c(0.0002007, 0.0002011, 0.0002001, 0.0002008, 0.0001998)), c(1, 1e4, 1e6))
steps("385", data.frame(x1 = c(135, 115, 137, 127), g = c("a", "b", "b", "b"), h = c("a", "b", "b", "b"), id = c("s13", "s13", "s13", "s14"), y = c(2, 1.9, 2, 1.8)), c(1, 10))
grid <- function(name, d, ...) { f <- lm(y ~ g * h + x1, data = d); cat("==", name, "\n"); print(as.data.frame(summary(ref_grid(f, ...))), digits = 7) }
a <- data.frame(x1 = c(3.08e12, 3.06e12), g = c("placebo", "drug"), h = c("low", "control"), y = c(44, 40))
grid("121", a); grid("121, x1 / 1e12", transform(a, x1 = x1 / 1e12))
b <- data.frame(x1 = c(150, 9300, 120), g = c("yes", "unknown", "yes"), h = c("A", "B", "B"), y = c(1e5, 1e5, 1e5))
grid("526, range", b, cov.reduce = range); grid("526, range, other y", transform(b, y = c(1, 2, 3)), cov.reduce = range)
