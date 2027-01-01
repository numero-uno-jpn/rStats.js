# watch1523j: a mixed model whose standard errors differ (the REML criterion along theta), and DescTools' Koopman interval with every success
suppressPackageStartupMessages(library(lme4))
d <- data.frame(x1 = c(2, 2, 2, 2, 2, 1, 2, 1, 2, 2, 2), g = c("unknown", "yes", "no", "no", "yes", "no", "yes", "yes", "unknown", "unknown", "yes"),
  h = c("low", "control", "control", "low", "control", "low", "control", "low", "control", "low", "low"),
  id = c("s10", "s10", "s10", "s11", "s11", "s12", "s13", "s14", "s14", "s15", "s15"), y = c(36.8, 35.6, 36.4, 37.3, 36.4, 36.4, 35.9, 37, 36.4, 36.4, 36.2))
dev <- suppressMessages(lmer(y ~ x1 + g + h + (1 | id), data = d)); cat("default: theta", getME(dev, "theta"), "REML", format(REMLcrit(dev), digits = 14), "\n")
for (s in c(0, 0.2, 0.5, 1, 1.5, 2, 3, 5, 10)) { g <- suppressWarnings(suppressMessages(lmer(y ~ x1 + g + h + (1 | id), data = d, start = s, control = lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))))); cat("start", s, "theta", getME(g, "theta"), "REML", format(REMLcrit(g), digits = 14), "\n") }
try1 <- function(n, e) cat(n, ":", tryCatch(format(e, digits = 10), error = function(e) paste("error:", conditionMessage(e))), "\n")
for (s in c("two.sided", "left", "right")) for (x in list(c(10, 10, 12, 15), c(10, 10, 15, 15), c(9, 10, 12, 15), c(20, 20, 12, 15)))
  try1(paste("koopman", s, paste(x, collapse = " ")), DescTools::BinomRatioCI(x[1], x[2], x[3], x[4], method = "koopman", conf.level = 0.9, sides = s))
