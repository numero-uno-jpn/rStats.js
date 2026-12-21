# check134-C2-roc2.R: follow-up of check134-C2-roc.R: SeSpPPVNPV with iid warns for every cutpoint with one time
# (R adds the time 0) and not with two: is it the time 0 (times c(0, 5)), one time without censoring, a single time
# with competing risks, and timeROC with iid and one time.
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(survival); library(timeROC) })
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(ok = TRUE, times = unname(v$times)) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) invokeRestart("muffleMessage")),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
set.seed(20261201)
n <- 40
marker <- round(rnorm(n), 1)
t1 <- rexp(n, exp(0.8 * marker) / 10); cc <- rexp(n, 1 / 15)
T <- round(pmin(t1, cc)) + 1
delta <- as.numeric(t1 <= cc)
res <- list(R = R.version.string)
sp <- function(times, ...) grab(SeSpPPVNPV(cutpoint = 0, T = T, delta = delta, marker = marker, cause = 1, times = times, ...))
res$sesp_0_5 <- sp(c(0, 5), iid = TRUE)
res$sesp_05_5 <- sp(c(0.5, 5), iid = TRUE)
res$sesp_5 <- sp(5, iid = TRUE)
res$sesp_5_10 <- sp(c(5, 10), iid = TRUE)
res$sesp_5_nocens <- grab(SeSpPPVNPV(cutpoint = 0, T = T, delta = rep(1, n), marker = marker, cause = 1, times = 5, iid = TRUE))
res$troc_5_iid <- grab(timeROC(T = T, delta = delta, marker = marker, cause = 1, times = 5, iid = TRUE))
res$troc_0_5_iid <- grab(timeROC(T = T, delta = delta, marker = marker, cause = 1, times = c(0, 5), iid = TRUE))
res$troc_05_5_iid <- grab(timeROC(T = T, delta = delta, marker = marker, cause = 1, times = c(0.5, 5), iid = TRUE))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
