# 1.34.0 check, group B: the R counterparts of the exported helpers without a test (genqInterval,
# heterogeneityIntervals, shewhartRules, easterSunday, kpssStatistic, kpssPValue, minRootModulus, ocsbCritical,
# nknotsSmspl) and of the self-start models' values and gradients: what the public functions return, to choose the
# oracle's calls (log: experiments/check134-B-log.md section 3)
suppressPackageStartupMessages({ library(metafor); library(meta); library(qcc); library(forecast); library(tseries); library(jsonlite) })
out <- list()
y <- c(0.1, 0.5, -0.2, 0.8, 0.3, 0.05); v <- c(0.04, 0.09, 0.05, 0.12, 0.03, 0.06); a <- c(1, 2, 1, 0.5, 3, 1)
fit <- rma(y, v, weights = a, method = "GENQ")
out$genq_tau2 <- fit$tau2
ci <- confint(fit)
out$genq_ci <- unname(ci$random["tau^2", ])
out$genq_ci_rows <- rownames(ci$random)
m <- metagen(TE = y, seTE = sqrt(v))
out$meta_fields <- list(Q = m$Q, k = m$k, H = m$H, lower.H = m$lower.H, upper.H = m$upper.H, I2 = m$I2,
  lower.I2 = m$lower.I2, upper.I2 = m$upper.I2, level.ma = m$level.ma)
set.seed(1); x <- c(rnorm(20), 3.5, rnorm(9, 1))
q <- qcc(x, type = "xbar.one", plot = FALSE)
out$qcc_names <- names(q)
out$qcc_violations <- q$violations
out$rules7 <- shewhart.rules(q)
out$rules3 <- shewhart.rules(q, run.length = 3)
out$rules_lim <- shewhart.rules(q, limits = matrix(c(-1, 1), 1, 2), run.length = 5)
e <- easter(ts(rep(0, 24), start = c(2024, 1), frequency = 12), easter.mon = TRUE)
out$easter <- as.numeric(e)
set.seed(2); w <- cumsum(rnorm(80))
k1 <- suppressWarnings(kpss.test(w, null = "Level"))
out$kpss_level <- list(statistic = unname(k1$statistic), parameter = unname(k1$parameter), p = k1$p.value)
k2 <- suppressWarnings(kpss.test(w, null = "Trend", lshort = FALSE))
out$kpss_trend <- list(statistic = unname(k2$statistic), parameter = unname(k2$parameter), p = k2$p.value)
out$polyroot <- min(Mod(polyroot(c(1, -0.5, 0.3))))
o <- ocsb.test(ts(rnorm(120), frequency = 12))
out$ocsb_names <- names(o)
out$ocsb_crit <- o$critical
out$nknots <- vapply(c(10, 49, 50, 51, 200, 1000, 5000), function(n) stats::.nknots.smspl(n), 0)
s <- SSlogis(c(4, 5, 6), 10, 5, 1.2)
out$sslogis <- list(value = as.numeric(s), gradient = unname(attr(s, "gradient")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
