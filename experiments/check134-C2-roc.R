# check134-C2-roc.R: the warnings of the timeROC family beyond experiments/tdroc119-edge.R (1.34.0, group C2):
# SeSpPPVNPV with a cutpoint above or below every marker, with and without iid, and at the largest and smallest
# marker; plotAUCcurve (drawn on a null device) with and without the confidence band; confint and compare on ordinary
# fits; timeROC with competing risks and iid. The data of tdroc119-edge.R (the "ties" set, regenerated).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(survival); library(timeROC); library(survivalROC) })
pdf(NULL)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) invokeRestart("muffleMessage")),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
make <- function(seed, n, cr, ties) {
  set.seed(seed)
  marker <- round(rnorm(n), if (ties) 1 else 6)
  other <- round(marker + rnorm(n), 6)
  t1 <- rexp(n, exp(0.8 * marker) / 10); t2 <- rexp(n, 1 / 15); cc <- rexp(n, 1 / 15)
  tt <- if (cr) pmin(t1, t2, cc) else pmin(t1, cc)
  T <- if (ties) round(tt) + 1 else round(tt, 6) + 0.5
  delta <- if (cr) ifelse(cc <= pmin(t1, t2), 0, ifelse(t1 <= t2, 1, 2)) else as.numeric(t1 <= cc)
  list(T = T, delta = delta, marker = marker, other = other)
}
d <- make(20261201, 40, FALSE, TRUE)
cr <- make(20261203, 50, TRUE, TRUE)
res <- list(R = R.version.string, d = d, cr = cr)
sp <- function(cut, ...) grab(SeSpPPVNPV(cutpoint = cut, T = d$T, delta = d$delta, marker = d$marker, cause = 1, times = 5, ...))
res$sesp_above_iid <- sp(100, iid = TRUE)
res$sesp_above <- sp(100)
res$sesp_below_iid <- sp(-100, iid = TRUE)
res$sesp_below <- sp(-100)
res$sesp_max_iid <- sp(max(d$marker), iid = TRUE)
res$sesp_min_iid <- sp(min(d$marker), iid = TRUE)
res$sesp_mid_iid <- sp(0, iid = TRUE)
res$sesp_above_two_times_iid <- grab(SeSpPPVNPV(cutpoint = 100, T = d$T, delta = d$delta, marker = d$marker, cause = 1, times = c(5, 10), iid = TRUE))
res$sesp_cr_above_iid <- grab(SeSpPPVNPV(cutpoint = 100, T = cr$T, delta = cr$delta, marker = cr$marker, cause = 1, times = 5, iid = TRUE))
x <- timeROC(T = d$T, delta = d$delta, marker = d$marker, cause = 1, times = c(5, 10, 15), iid = TRUE)
y <- timeROC(T = d$T, delta = d$delta, marker = d$other, cause = 1, times = c(5, 10, 15), iid = TRUE)
res$compare <- grab(compare(x, y))
res$compare_adj <- grab({ set.seed(1); compare(x, y, adjusted = TRUE) })
res$confint <- grab({ set.seed(1); confint(x, n.sim = 200) })
res$plotauc <- grab(plotAUCcurve(x))
res$plotauc_ci <- grab(plotAUCcurve(x, conf.int = TRUE))
res$plotauc_band <- grab({ set.seed(1); plotAUCcurve(x, conf.int = TRUE, conf.band = TRUE) })
res$plotaucdiff <- grab({ set.seed(1); plotAUCcurveDiff(x, y, conf.int = TRUE, conf.band = TRUE) })
xc <- timeROC(T = cr$T, delta = cr$delta, marker = cr$marker, cause = 1, times = c(5, 10), iid = TRUE)
res$cr_fit <- grab(timeROC(T = cr$T, delta = cr$delta, marker = cr$marker, cause = 1, times = c(5, 10), iid = TRUE))
res$cr_confint <- grab({ set.seed(1); confint(xc, n.sim = 200) })
res$sroc_nne <- grab(survivalROC(Stime = d$T, status = d$delta, marker = d$marker, predict.time = 8, span = 0.25 * 40^(-0.2)))
res$sroc_nne_tiny <- grab(survivalROC(Stime = d$T, status = d$delta, marker = d$marker, predict.time = 8, span = 0.001))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
