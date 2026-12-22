suppressMessages(library(WeightIt))
set.seed(5)
n <- 80
x1 <- round(rnorm(n), 3); x2 <- round(runif(n), 3)
a <- rbinom(n, 1, plogis(-0.3 + 0.8 * x1 - 0.5 * x2))
d <- data.frame(a, x1, x2)
fmt <- function(v) format(v, digits = 12)
for (lk in c("cauchit", "cloglog")) {
  for (m in c("cbps", "ipt")) {
    r <- try(weightit(a ~ x1 + x2, data = d, method = m, link = lk, estimand = "ATE"), silent = TRUE)
    if (inherits(r, "try-error")) cat(m, lk, "ERROR", conditionMessage(attr(r, "condition")), "\n")
    else cat(m, lk, "w[1:5]", fmt(r$weights[1:5]), "ps[1:3]", fmt(r$ps[1:3]), "\n")
  }
}
for (est in c("ATT", "ATC")) {
  r <- weightit(a ~ x1 + x2, data = d, method = "cbps", link = "cloglog", estimand = est)
  cat("cbps cloglog", est, "w[1:5]", fmt(r$weights[1:5]), "\n")
}
