# 1.35.1 P3 (p3o): glmnet's first lambda (9.9e35 in fuzz1351-regression-glmnet on short paths) and how dfmax and pmax
# cut the path (rStats.js threw "no lambda values satisfy dfmax and pmax" where R returned a fit). Public calls only.
# Run: cat experiments/check1351-p3o-glmnetprobe1.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages(library(glmnet))
set.seed(1)
n <- 20; x <- matrix(rnorm(n * 3), n, 3); y <- drop(x %*% c(1, -0.5, 0.25)) + rnorm(n)
p <- function(...) cat(..., "\n")
f17 <- function(v) paste(format(v, digits = 17), collapse = " ")
xs <- scale(x, scale = apply(x, 2, function(v) sqrt(mean((v - mean(v))^2))))
p("lambda_max (1/n formula)", f17(max(abs(crossprod(xs, y - mean(y)))) / n))
for (k in c(1, 2, 3, 5)) { f <- glmnet(x, y, nlambda = k); p("nlambda", k, "lambda", f17(f$lambda), "df", f$df) }
f <- glmnet(x, y, nlambda = 2, lambda.min.ratio = 0.5); p("nlambda 2 ratio 0.5 lambda", f17(f$lambda))
f <- glmnet(x, y, nlambda = 3, lambda.min.ratio = 0.5); p("nlambda 3 ratio 0.5 lambda", f17(f$lambda))
f <- glmnet(x, y, nlambda = 2, alpha = 0); p("alpha 0 nlambda 2 lambda", f17(f$lambda))
f <- glmnet(x, y, nlambda = 3, alpha = 0); p("alpha 0 nlambda 3 lambda", f17(f$lambda))
f <- glmnet(x, y, fdev = 0.5); p("fdev 0.5 lambda", f17(f$lambda), "df", f$df)
f <- glmnet(x, y, devmax = 0.1); p("devmax 0.1 lambda", f17(f$lambda), "df", f$df, "dev", f17(f$dev.ratio))
for (fam in c("binomial", "poisson")) {
  yy <- if (fam == "binomial") as.numeric(y > 0) else rpois(n, exp(0.3 * x[, 1]))
  f <- glmnet(x, yy, family = fam, nlambda = 2); p(fam, "nlambda 2 lambda", f17(f$lambda))
  f <- glmnet(x, yy, family = fam, nlambda = 3); p(fam, "nlambda 3 lambda", f17(f$lambda))
}
for (dm in c(1, 2)) for (pm in c(1, 2, 3)) {
  r <- tryCatch({ f <- glmnet(x, y, dfmax = dm, pmax = pm); paste("lambda", length(f$lambda), "df", paste(f$df, collapse = " ")) }, error = function(e) paste("error", conditionMessage(e)), warning = function(w) paste("warning", conditionMessage(w)))
  p("auto dfmax", dm, "pmax", pm, r)
  r <- tryCatch({ f <- glmnet(x, y, dfmax = dm, pmax = pm, lambda = c(0.5, 0.1, 0.01)); paste("lambda", f17(f$lambda), "df", paste(f$df, collapse = " ")) }, error = function(e) paste("error", conditionMessage(e)), warning = function(w) paste("warning", conditionMessage(w)))
  p("given dfmax", dm, "pmax", pm, r)
  r <- tryCatch({ f <- glmnet(x, y, dfmax = dm, pmax = pm, lambda = c(0.01, 0.005)); paste("lambda", f17(f$lambda), "df", paste(f$df, collapse = " ")) }, error = function(e) paste("error", conditionMessage(e)), warning = function(w) paste("warning", conditionMessage(w)))
  p("given small dfmax", dm, "pmax", pm, r)
}
