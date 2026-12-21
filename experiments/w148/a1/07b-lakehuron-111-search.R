# A1 item 1 (07b): is LakeHuron's ARIMA(1,1,1) Inf in forecast 9.1.0's auto.arima also outside the stepwise path?
# (07: Arima gives AICc 221.396 by CSS-ML and 221.057 by ML, the roots far from the unit circle)
suppressPackageStartupMessages({ library(forecast); library(jsonlite) })
full <- capture.output(f1 <- auto.arima(LakeHuron, max.p = 1, max.q = 1, max.d = 1, stepwise = FALSE, approximation = FALSE, trace = TRUE))
step <- capture.output(f2 <- auto.arima(LakeHuron, start.p = 1, start.q = 1, max.p = 1, max.q = 1, trace = TRUE, allowdrift = FALSE))
cat(toJSON(list(forecast = as.character(packageVersion("forecast")), full = full, stepwise_nodrift = step), auto_unbox = TRUE), "\n")
