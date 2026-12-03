# 1.35.0 diag3: survivalROC's NNE on random data with censoring, tied times and tied markers (to check a candidate
# estimator written from the neighbourhoods read in nne2-nne5)
suppressPackageStartupMessages({ library(survivalROC); library(jsonlite) })
set.seed(6)
sets <- list()
for (k in 1:8) {
  n <- c(15, 30, 50, 80, 25, 40, 60, 100)[k]
  tm <- if (k %% 2 == 0) round(rexp(n, 0.1), 0) + 1 else rexp(n, 0.1)
  st <- rbinom(n, 1, 0.7)
  mk <- if (k > 4) round(rnorm(n), 1) else rnorm(n)
  sets[[k]] <- list(time = tm, status = st, marker = mk)
}
cases <- list()
for (k in seq_along(sets)) {
  d <- sets[[k]]
  pts <- quantile(d$time, c(0.3, 0.6))
  for (pt in pts) {
    for (sp in c(0.05, 0.1, 0.25 * length(d$time)^(-0.2), 0.4)) for (w in c("symmetric", "asymmetric")) {
      msg <- capture.output(res <- tryCatch(survivalROC(Stime = d$time, status = d$status, marker = d$marker, predict.time = pt, span = sp, window = w), error = function(e) paste("ERROR", conditionMessage(e))))
      cases[[length(cases) + 1]] <- list(set = k, predict.time = pt, span = sp, window = w, res = res)
    }
    for (la in c(0.01, 0.03, 0.1)) {
      msg <- capture.output(res <- tryCatch(survivalROC(Stime = d$time, status = d$status, marker = d$marker, predict.time = pt, lambda = la), error = function(e) paste("ERROR", conditionMessage(e))))
      cases[[length(cases) + 1]] <- list(set = k, predict.time = pt, lambda = la, res = res)
    }
  }
}
cat(toJSON(list(sets = sets, cases = cases), digits = NA, auto_unbox = TRUE, null = "null"))
