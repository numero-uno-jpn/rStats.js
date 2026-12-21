# 1.32.0 experiment 22: the risky ARMAacf / ARMAtoMA calls (negative, NA and vector lag.max, very long lags)
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
av <- function(x) if (is.numeric(x)) list(v = as.vector(x), names = names(x), dim = dim(x)) else x
out <- list()
out$ar3_lagneg <- cap(av(ARMAacf(c(0.6, 0.3, -0.2), lag.max = -1)))
out$ar3_lagNA <- cap(av(ARMAacf(c(0.6, 0.3, -0.2), lag.max = NA)))
out$large_lag <- cap({ v <- ARMAacf(0.9, 0.2, lag.max = 2000); list(n = length(v), last = v[2001], v100 = v[101]) })
out$tma_lagneg <- cap(av(ARMAtoMA(0.5, 0.3, -2)))
out$tma_lagNA <- cap(av(ARMAtoMA(0.5, 0.3, NA)))
out$tma_lagvec <- cap(av(ARMAtoMA(0.5, 0.3, c(3, 4))))
out$tma_big <- cap({ v <- ARMAtoMA(0.9, 0.2, 5000); list(n = length(v), last = v[5000]) })
out$tma_explode <- cap({ v <- ARMAtoMA(1.5, numeric(0), 2000); list(last = v[2000]) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
