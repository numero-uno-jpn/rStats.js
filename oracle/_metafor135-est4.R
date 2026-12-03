# 1.35.0 metafor, the rest, experiment 4 (probe): where R's GENQM is 0 and its GENQ interval empty (experiment 3: two
# positive weights among zeros, and k = 200): two studies whose Q_a is between the median and the mean of its
# distribution at tau2 = 0, and the first k of experiment 3's 200 studies for k = 25, 50, 100, 150 (log 1).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
tight <- list(tol = 1e-13)
out$two <- try1(c(genqm = rma(c(0.1, 0.25), c(0.01, 0.02), method = "GENQM", weights = c(1, 2), control = tight)$tau2,
  genq = rma(c(0.1, 0.25), c(0.01, 0.02), method = "GENQ", weights = c(1, 2))$tau2))
out$twoZero <- try1(c(genqm = rma(c(0.1, 0.25, 0.3), c(0.01, 0.02, 0.03), method = "GENQM", weights = c(1, 2, 0), control = tight)$tau2))
out$three <- try1(c(genqm = rma(c(0.1, 0.25, 0.3), c(0.01, 0.02, 0.03), method = "GENQM", weights = c(1, 2, 1e-9), control = tight)$tau2))
set.seed(135)
kk <- 200; vv <- round(runif(kk, 0.01, 0.2), 4); yy <- round(rnorm(kk, 0.2, sqrt(vv + 0.05)), 3); ww <- round(runif(kk, 1, 100))
for (m in c(25, 50, 100, 150)) {
  s <- seq_len(m)
  out[[paste0("k", m)]] <- try1(list(genqm = rma(yy[s], vv[s], method = "GENQM", weights = ww[s], control = tight)$tau2,
    genq = rma(yy[s], vv[s], method = "GENQ", weights = ww[s])$tau2,
    ci = unname(confint(rma(yy[s], vv[s], method = "GENQ", weights = ww[s]), control = tight)$random[1, ])))
}
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
