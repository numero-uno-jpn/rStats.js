source("/oracle/_htest.R")
suppressPackageStartupMessages(library(survivalROC))

# survivalROC's nearest-neighbour estimator (fixture survivalRocNne; 1.35.0, oracle/tdroc-behaviour.md section
# "1.35.0: survivalROC's NNE"): cut.values, TP, FP, Survival and AUC of survivalROC(method = "NNE") with span (both
# windows) or lambda, on random data with censoring, tied times and tied markers, the help's mayo example, given
# cut values and a missing marker. The rule behind it was read from designed inputs (experiments/feat135-diag3-nne*.R,
# log experiments/feat135-diag3-log.md); no source was read.
#   Arguments: time, status, marker, predict.time, span, lambda, window, cut.values.
#   Expected: cut (cut.values without the leading -Inf), TP, FP, Survival, AUC.

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
set.seed(135)
for (k in 1:6) {
  n <- c(15, 40, 80, 25, 60, 150)[k]
  tm <- if (k %% 2 == 0) round(rexp(n, 0.1)) + 1 else signif(rexp(n, 0.1), 6)
  st <- rbinom(n, 1, 0.7)
  mk <- if (k > 3) round(rnorm(n), 1) else signif(rnorm(n), 6)
  pt <- unname(quantile(tm, c(0.3, 0.6), type = 1))
  for (p in pt) {
    for (sp in c(0.05, 0.25 * n^(-0.2), 0.4)) for (w in c("symmetric", "asymmetric"))
      add(time = I(tm), status = I(st), marker = I(mk), predict.time = p, span = sp, window = w)
    for (la in c(0.02, 0.1)) add(time = I(tm), status = I(st), marker = I(mk), predict.time = p, lambda = la)
  }
}
d <- list(time = I(signif(rexp(30, 0.2), 6)), status = I(rbinom(30, 1, 0.6)), marker = I(signif(rnorm(30), 6)))
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, span = 0)
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, span = 1)
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, span = 0.2, lambda = 0.1)   # span wins
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, span = 0.2, cut.values = I(c(0.5, -0.5, 0)))
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, span = 0.2, cut.values = I(0))
add(time = d$time, status = d$status, marker = d$marker, predict.time = 3, lambda = 1)                # all neighbours
add(time = d$time, status = d$status, marker = d$marker, predict.time = 100, span = 0.2)              # after the last time
add(time = d$time, status = d$status, marker = I(replace(unclass(d$marker), 3, NA)), predict.time = 3, span = 0.2)
add(time = d$time, status = d$status, marker = I(rep(1, 30)), predict.time = 3, span = 0.2)
add(time = d$time, status = d$status, marker = I(round(unclass(d$marker))), predict.time = 3, span = 0.3)  # few values
# the help's example: mayo, predict.time 365, span = 0.25 * nobs^(-0.20)
data(mayo, package = "survivalROC")
add(time = I(mayo$time), status = I(mayo$censor), marker = I(mayo$mayoscore4), predict.time = 365, span = 0.25 * nrow(mayo)^(-0.2))
add(time = I(mayo$time), status = I(mayo$censor), marker = I(mayo$mayoscore5), predict.time = 365, span = 0.25 * nrow(mayo)^(-0.2), window = "asymmetric")
add(time = I(mayo$time), status = I(mayo$censor), marker = I(mayo$mayoscore5), predict.time = 1000, lambda = 0.05)

write_htest_fixture("survivalRocNne", cases, function(a) {
  r <- NULL
  invisible(capture.output(r <- call_with(survivalROC, list(Stime = unclass(a$time), status = unclass(a$status),
    marker = unclass(a$marker), predict.time = a$predict.time, span = a$span, lambda = a$lambda,
    window = if (is.null(a$window)) "symmetric" else a$window, cut.values = if (is.null(a$cut.values)) NULL else unclass(a$cut.values)))))
  list(cut = I(num2str(r$cut.values[-1])), TP = I(num2str(r$TP)), FP = I(num2str(r$FP)), Survival = num2str(r$Survival),
       AUC = num2str(r$AUC))
})
