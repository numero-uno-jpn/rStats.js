# 1.30.0 experiment 12: the trace of smooth.spline's search for spar (control.spar = list(trace = TRUE)), captured as text
suppressPackageStartupMessages(library(jsonlite))
set.seed(5)
x30 <- sort(round(runif(30, 0, 10), 3)); y30 <- sin(x30) + rnorm(30, sd = 0.3)
out <- list()
out$gcv <- capture.output(f <- smooth.spline(x30, y30, control.spar = list(trace = TRUE)))
out$gcv_spar <- f$spar
out$cv <- capture.output(f <- smooth.spline(x30, y30, cv = TRUE, control.spar = list(trace = TRUE)))
out$cv_spar <- f$spar
out$df5 <- capture.output(f <- smooth.spline(x30, y30, df = 5, control.spar = list(trace = TRUE)))
out$df5_spar <- f$spar
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
