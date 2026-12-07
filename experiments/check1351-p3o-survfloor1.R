# 1.35.1 P3 (p3o): BUG-reg-15 fixed in rStats.js (NEW-reg-82). survreg on 8 rows, one of weight 1e8 and an outlier at
# 50: R's fit, its reported log-likelihood, and the true one at R's estimates (log space: extreme value log f = z - e^z),
# and at rStats.js's estimates (location 1.204588762360385, scale 3.1149193758506337).
# Run: cat experiments/check1351-p3o-survfloor1.R | Rscript --vanilla -   (x86_64 R, rstats-oracle-amd64:4.6.2)
suppressPackageStartupMessages(library(survival))
y <- c(1, 1.1, 0.9, 1.05, 0.95, 1.2, 0.8, 50); w <- c(1e8, rep(1, 7))
true_ll <- function(mu, s) { z <- (y - mu) / s; sum(w * (z - exp(z) - log(s))) }
p <- function(...) cat(..., "\n")
for (d in c("extreme", "gaussian", "logistic")) {
  f <- withCallingHandlers(survreg(Surv(y, rep(1, 8)) ~ 1, dist = d, weights = w),
    warning = function(m) { p(d, "warning:", conditionMessage(m)); invokeRestart("muffleWarning") })
  p(d, "coef", format(coef(f), digits = 17), "scale", format(f$scale, digits = 17), "loglik", format(f$loglik, digits = 17), "iter", f$iter)
  if (d == "extreme") p(d, "true loglik at R's estimates", format(true_ll(coef(f)[[1]], f$scale), digits = 17))
}
p("extreme true loglik at rStats.js's estimates", format(true_ll(1.204588762360385, 3.1149193758506337), digits = 17))
for (h in c(-1e-4, 1e-4)) p("extreme true loglik, scale times", 1 + h, format(true_ll(1.204588762360385, 3.1149193758506337 * (1 + h)), digits = 17))
for (h in c(-1e-4, 1e-4)) p("extreme true loglik, location plus", h, format(true_ll(1.204588762360385 + h, 3.1149193758506337), digits = 17))
