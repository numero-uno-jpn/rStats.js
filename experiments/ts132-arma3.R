# 1.32.0 experiment 23: ARMAacf(..., lag.max = 0, pacf = TRUE) crashes R (segfault, observed in experiment 21): this script is
# expected to end with an R crash and no JSON. Kept as the evidence of the crash; the same call with ma / empty models, and the
# neighbouring lag.max = 1, are in ts132-arma.R.
suppressPackageStartupMessages(library(jsonlite))
x <- ARMAacf(0.8, lag.max = 0, pacf = TRUE)
cat(toJSON(list(value = as.vector(x)), auto_unbox = TRUE, digits = NA))
