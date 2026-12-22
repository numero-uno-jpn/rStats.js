# B3 item 8 (found.md, from A0's D1551): lmer under ML on 4 rows with 3 fixed effects and 2 groups (public outputs)
suppressPackageStartupMessages(library(lme4))
d <- data.frame(y = c(1.2, 0.4, 2.9, 2.1), x1 = c(0, 1, 0, 1), x2 = c(0.3, 0.1, 0.9, 0.2), g = c("a", "a", "b", "b"))
for (reml in c(FALSE, TRUE)) {
  r <- withCallingHandlers(tryCatch({
    f <- lmer(y ~ x1 + x2 + (1 | g), d, REML = reml)
    cat("REML", reml, "theta", sprintf("%.10g", getME(f, "theta")), "sigma", sprintf("%.10g", sigma(f)), "logLik", sprintf("%.10g", logLik(f)), "fixef", sprintf("%.10g", fixef(f)), "\n")
  }, error = function(e) cat("REML", reml, "ERROR:", conditionMessage(e), "\n")),
  warning = function(w) { cat("REML", reml, "WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") },
  message = function(m) { cat("REML", reml, "MESSAGE:", conditionMessage(m)); invokeRestart("muffleMessage") })
}
# the ML deviance at theta 1, 10, 100, 1000: the fits started there with the optimiser stopped at once (maxfun 1)
for (t in c(0.5, 1, 10, 100, 1000)) {
  f <- suppressWarnings(suppressMessages(lmer(y ~ x1 + x2 + (1 | g), d, REML = FALSE, start = t, control = lmerControl(optimizer = "bobyqa", optCtrl = list(maxfun = 1), calc.derivs = FALSE))))
  cat("start", t, "theta", getME(f, "theta"), "ML deviance", sprintf("%.10g", deviance(f)), "\n")
}
# the fit with g as a fixed factor: the residuals are 0
print(residuals(lm(y ~ x1 + x2 + g, d)))
