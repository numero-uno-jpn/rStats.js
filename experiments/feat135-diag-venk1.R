# 1.35.0 pROC Venkatraman (experiments/feat135-diag-log.md): the directions of the curves of the unpaired cases of
# oracle/rocvenkatraman.R, and roc.test's warning about different directions.
suppressPackageStartupMessages(library(pROC))
set.seed(20261203)
y <- rep(0:1, c(30, 25)); x1 <- round(rnorm(55) + y, 1); x2 <- round(x1 + rnorm(55, 0, 0.8), 1)
u <- list(controls1 = round(rnorm(20), 2), cases1 = round(rnorm(20, 1), 2), controls2 = round(rnorm(25), 2), cases2 = round(rnorm(15, 0.6), 2))
r1 <- roc(controls = u$controls1, cases = u$cases1, quiet = TRUE); r2 <- roc(controls = u$controls2, cases = u$cases2, quiet = TRUE)
cat(r1$direction, r2$direction, auc(r1), auc(r2), "\n")
set.seed(3); t <- roc.test(r1, r2, method = "venkatraman", boot.n = 150); print(t$statistic); print(t$p.value)
r1b <- roc(controls = u$controls1, cases = u$cases1, quiet = TRUE, direction = "<")
r2b <- roc(controls = u$controls2, cases = u$cases2, quiet = TRUE, direction = "<")
set.seed(3); print(tryCatch(roc.test(r1b, r2b, method = "venkatraman", boot.n = 150)$statistic, warning = function(w) conditionMessage(w)))
# controls and cases of a curve: stored order
print(head(r1$predictor)); print(head(r1$response)); print(r1$levels)
r3 <- roc(c(rep(0, 20), rep(1, 20)), c(u$controls1, u$cases1), quiet = TRUE)
set.seed(3); print(roc.test(r3, r2, method = "venkatraman", boot.n = 150)$statistic)
