# W1 numerics, second batch, item 3 (D1443): decompose, thetaf and tseries's pp.test with a missing value at an end
# of the series: what R returns, against the same function on the series without that value. Public calls and printed
# values only.
suppressPackageStartupMessages({ library(forecast); library(tseries) })
d17 <- function(x) paste(format(x, digits = 17), collapse = " ")
run <- function(label, expr) {
  cat("==", label, "\n")
  ws <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }),
    error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
  if (length(ws)) cat("WARNINGS:", paste(ws, collapse = " | "), "\n")
  r
}
set.seed(1443)
X <- list()
for (k in 1:3) X[[k]] <- 10 + 2 * sin(2 * pi * (1:48) / 12) + 0.04 * (1:48) + rnorm(48, sd = 0.7)
for (k in seq_along(X)) {
  x <- X[[k]]
  cat("#### series", k, "\nx", d17(x), "\n")
  for (pl in list(1, 48, c(1, 2), c(47, 48), c(1, 48))) {
    y <- replace(x, pl, NA)
    lab <- paste("missing", paste(pl, collapse = ","))
    for (type in c("additive", "multiplicative")) {
      d <- run(paste("decompose", type, lab), decompose(ts(y, frequency = 12), type = type))
      if (!is.null(d)) cat("figure", d17(d$figure), "\ntrend", d17(as.numeric(d$trend)), "\nseasonal", d17(as.numeric(d$seasonal)), "\nrandom", d17(as.numeric(d$random)), "\n")
    }
    t1 <- run(paste("thetaf", lab), thetaf(y, h = 3))
    if (!is.null(t1)) cat("mean", d17(as.numeric(t1$mean)), "\nlower", d17(as.numeric(t1$lower)), "\nfitted", d17(as.numeric(t1$fitted)), "\n")
    t2 <- run(paste("thetaf ts12", lab), thetaf(ts(y, frequency = 12), h = 3))
    if (!is.null(t2)) cat("mean", d17(as.numeric(t2$mean)), "\n")
    p <- run(paste("pp.test", lab), pp.test(y))
    if (!is.null(p)) cat("statistic", d17(p$statistic), "p", d17(p$p.value), "lag", p$parameter, "\n")
  }
  # the same functions without the missing values at the ends (the series shortened)
  for (keep in list(2:48, 1:47, 3:48, 1:46, 2:47)) {
    lab <- paste("kept", min(keep), max(keep))
    t1 <- run(paste("thetaf", lab), thetaf(x[keep], h = 3))
    if (!is.null(t1)) cat("mean", d17(as.numeric(t1$mean)), "\n")
    p <- run(paste("pp.test", lab), pp.test(x[keep]))
    if (!is.null(p)) cat("statistic", d17(p$statistic), "p", d17(p$p.value), "lag", p$parameter, "\n")
  }
}
