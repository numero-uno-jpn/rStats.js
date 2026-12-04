# check1351-emmixed-mixedprobe2 (1.35.1 P1): the Wald interval of a glmer fit with nAGQ 5 and x at about 1e-6
# (fuzz1351-mixed-new case 523: rStats.js's x interval 104934 to 425253 at level 0.5, R's 110796 to 419391, with
# "unable to evaluate scaled gradient"); the same with x times 2^20 and 1e5 (rStats.js's limits scale exactly). Does
# R's interval scaled back move to rStats.js's? Public calls only.
suppressPackageStartupMessages(library(lme4))
GTIGHT <- glmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
options(digits = 15)
D <- data.frame(yb = c(1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, NA, 1, 1, 0, 0, 0, 0), x = c(0, 0.000003814697265625, 0.000003814697265625, 0.0000019073486328125, 0.000005722045898437501, 0.000005722045898437501, 0.000003814697265625, 0.000005722045898437501, 0, 0.000003814697265625, 0.0000019073486328125, 0.0000019073486328125, 0.00000762939453125, 0.000005722045898437501, 0.000005722045898437501, 0.000005722045898437501, 0.000003814697265625, 0.000005722045898437501, 0.000005722045898437501, 0.000003814697265625, 0.000003814697265625, 0.000005722045898437501, 0.000003814697265625, 0.00000762939453125, 0.000003814697265625, 0.00000762939453125, 0.000003814697265625, 0.000003814697265625, 0.0000019073486328125, 0.000003814697265625), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s03", "s03", "s03", "s03", "s03", "s04", "s04", "s04", "s04", "s04", "s05", "s05", "s05", "s05", "s05", "s06", "s06", "s06", "s06", "s06"))
for (k in c(1, 2^20, 1e5)) {
  Dk <- transform(D, x = x * k)
  f <- withCallingHandlers(glmer(yb ~ x + (1 | S), data = Dk, family = binomial(), nAGQ = 5, control = GTIGHT),
    warning = function(w) { cat("  warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
  ci <- confint(f, method = "Wald", level = 0.5)
  cat("k", k, "theta", getME(f, "theta"), "\n")
  cat("  lower", ci[, 1], " upper", ci[, 2], "\n  x scaled back", ci[3, ] * k, "\n")
}
