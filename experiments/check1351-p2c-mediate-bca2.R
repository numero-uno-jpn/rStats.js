# 1.35.1 P2 (causal): case 1270 of experiments/fuzz1351-causal-fns.json (mediate, probit models, boot = TRUE, bca, sims
# 100, control.value -1): its p-values against 2 min(mean(x > 0), mean(x < 0)) of the returned draws, and the draws'
# zeros. Public outputs only.
suppressPackageStartupMessages(library(mediation))
GDM <- data.frame(t = c(1, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1), m = c(1, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0), y = c(0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1), cc = c(2.1869999999999998, 7.6920000000000002, 2.3599999999999999, 2.3620000000000001, 343.80599999999998, 5.1500000000000004, 0.96199999999999997, 14.414, 0.59899999999999998, 1.0740000000000001, 0.90300000000000002, 0.35099999999999998, 15.061999999999999, 6.0449999999999999, 2.8100000000000001, 2.5150000000000001, 3.9039999999999999, 0.71799999999999997, 1.702, 4.2290000000000001))
fm <- glm(m ~ t + cc, family = binomial(link = "probit"), data = GDM)
fy <- glm(y ~ t + m + cc, family = binomial(link = "probit"), data = GDM)
set.seed(499746773)
r <- suppressMessages(mediate(fm, fy, treat = "t", mediator = "m", control.value = -1, boot = TRUE, boot.ci.type = "bca", conf.level = 0.9, robustSE = FALSE, sims = 100))
for (k in c("d0", "d1", "n0")) {
  x <- r[[paste0(k, ".sims")]]
  cat(k, "p", r[[paste0(k, ".p")]], "A", 2 * min(mean(x > 0), mean(x < 0)), "zeros", sum(x == 0), "NA", sum(is.na(x)), "n", length(x), "\n")
  cat("  draws", sprintf("%.17g", x), "\n")
}
