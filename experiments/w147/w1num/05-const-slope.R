# W1 numerics item 5 (D1095): lmer with a random slope on a constant column (not identifiable). Public calls only.
suppressPackageStartupMessages(library(lme4))
S <- rep(c("a", "b", "c", "d"), each = 3)
y <- c(1.2, 1.9, 1.4, 2.8, 3.1, 2.5, 0.7, 1.1, 0.4, 2.2, 2.6, 1.8)
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r, digits = 15)
}
for (cc in c(1, 2^-1000, 4e-306)) {
  show(paste("x =", cc), { f <- lmer(y ~ x + (x | S), data.frame(y = y, x = cc, S = S)); list(theta = getME(f, "theta"), reml = deviance(f, REML = TRUE), fixef = fixef(f)) })
}
show("intercept only", { f <- lmer(y ~ 1 + (1 | S), data.frame(y = y, S = S)); list(theta = getME(f, "theta"), reml = deviance(f, REML = TRUE)) })
