suppressPackageStartupMessages(library(pROC))
tp <- function(e) { res <- try(print(e), silent = TRUE); if (inherits(res, "try-error")) cat("ERR:", conditionMessage(attr(res, "condition")), "\n") }
d2 <- list(controls = c(1, 2, 2, 3, 5, 7, 4, 3), cases = c(2, 4, 5, 5, 8, 9, 10, 6))
r <- roc(controls = d2$controls, cases = d2$cases, quiet = TRUE)
s <- smooth(r, method = "fitdistr", n = 6)
tp(s$sensitivities); tp(s$specificities); tp(auc(s)); tp(s$smoothing.args)
s <- smooth(r, method = "fitdistr", density = "logistic", n = 6)
tp(s$sensitivities); tp(s$specificities); tp(auc(s)); tp(s$smoothing.args)
for (df in c("lognormal", "gamma", "weibull", "cauchy", "exponential", "t", "geometric", "poisson", "negative binomial", "log-normal")) {
  cat("==", df, "\n")
  s <- try(smooth(r, method = "fitdistr", density = df, n = 5), silent = TRUE)
  if (inherits(s, "try-error")) cat("ERR:", conditionMessage(attr(s, "condition")), "\n") else { print(s$sensitivities); print(s$specificities); print(auc(s)) }
}
s <- smooth(r, method = "fitdistr", n = 4, density = "normal"); tp(s$sensitivities)
r2 <- roc(controls = -d2$controls, cases = -d2$cases, quiet = TRUE, direction = ">")
s <- smooth(r2, method = "fitdistr", n = 5); tp(s$sensitivities); tp(s$specificities); tp(auc(s)); tp(s$smoothing.args)
tp(smooth(r, method = "fitdistr", n = 1))
tp(smooth(r, method = "fitdistr", n = 3, start = list(mean = 1, sd = 1))$sensitivities)
