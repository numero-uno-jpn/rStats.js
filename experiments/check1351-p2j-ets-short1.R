# 1.35.1 P2j ets probe 1 (UNRESOLVED-ts-5): forecast's ets on 2 to 5 values (its simple fits). Designed series: a
# rising line, a line with one bump, a falling line, positive values; frequency 1 and 4; the model left out, "ANN",
# "AAN", "MAN", "MNN", "AAN" with damped TRUE, "ZZZ" with damped FALSE. The method, the parameters, sigma2, mse and the
# two forecasts, or the error, and the warnings.
suppressPackageStartupMessages(library(jsonlite))
series <- list(rise = c(10, 11, 12, 13, 14), bump = c(10, 13, 11, 12, 14), fall = c(14, 12.5, 12, 10, 9.5))
models <- list(list(), list(model = "ANN"), list(model = "AAN"), list(model = "MAN"), list(model = "MNN"),
  list(model = "AAN", damped = TRUE), list(model = "ZZZ", damped = FALSE), list(model = "AAA"))
out <- list()
for (sn in names(series)) for (n in 2:5) for (f in c(1, 4)) for (mi in seq_along(models)) {
  y <- ts(series[[sn]][seq_len(n)], frequency = f)
  w <- character(0)
  r <- withCallingHandlers(tryCatch({
    fit <- do.call(function(...) forecast::ets(y, ...), models[[mi]])
    fc <- forecast::forecast(fit, h = 2, PI = FALSE)
    list(method = fit$method, par = as.list(fit$par), sigma2 = fit$sigma2, mse = fit$mse, mean = as.vector(fc$mean))
  }, error = function(e) list(error = conditionMessage(e))), warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  out[[length(out) + 1]] <- c(list(series = sn, n = n, frequency = f, model = models[[mi]]), r, list(warnings = I(unique(w))))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
