# 1.32.0 experiment 26: what tsdiag draws for StructTS and Arima fits (numbers read from the recorded plot) against Box.test (Ljung-Box)
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
collect <- function(x, depth = 0) {
  if (depth > 6 || is.function(x)) return(list())
  if (is.numeric(x) || is.character(x) || is.logical(x)) return(list(x))
  if (is.list(x) || is.pairlist(x)) { r <- list(); for (e in as.list(x)) r <- c(r, collect(e, depth + 1)); return(r) }
  list()
}
calls <- function(expr) {
  pdf(NULL); dev.control("enable"); on.exit(dev.off())
  expr
  dl <- recordPlot()[[1]]
  res <- list()
  for (i in seq_along(dl)) { e <- collect(dl[[i]]); nm <- if (length(e) && is.character(e[[1]])) e[[1]][1] else ""
    if (nm %in% c("C_plotXY", "C_segments", "C_abline", "C_plot_window", "C_text", "C_title", "C_axis")) res[[length(res) + 1]] <- list(kind = nm, nums = Filter(function(z) is.numeric(z) && length(z) > 1, e[-1]), strs = Filter(function(z) is.character(z), e[-1])) }
  res
}
summ <- function(cl) lapply(cl, function(z) list(kind = z$kind, nums = lapply(z$nums, function(v) if (length(v) > 60) list(len = length(v), head = v[1:6], tail = tail(v, 3)) else v), strs = unlist(z$strs)))
out <- list()
fit <- StructTS(log10(UKgas), "BSM")
out$structts_calls <- cap(summ(calls(tsdiag(fit))))
lb <- function(res, lags, fitdf = 0) vapply(1:lags, function(i) Box.test(res, i, type = "Ljung-Box", fitdf = fitdf)$p.value, 0)
out$structts_lb <- list(resid_head = as.vector(fit$residuals)[1:5], p_fitdf0 = lb(fit$residuals, 10), p_fitdf0_dropfirst = lb(fit$residuals[-1], 10))
fa <- arima(lh, c(1, 0, 0))
out$arima_calls <- cap(summ(calls(tsdiag(fa))))
out$arima_lb <- list(p_fitdf0 = lb(fa$residuals, 10), p_fitdf1 = lb(fa$residuals, 10, 1), std_head = (fa$residuals / sqrt(fa$sigma2))[1:4])
out$arima_gof5 <- cap(summ(calls(tsdiag(fa, gof.lag = 5))))
out$structts_gof5 <- cap(summ(calls(tsdiag(fit, gof.lag = 5))))
out$structts_gof20 <- cap(summ(calls(tsdiag(fit, gof.lag = 20))))
fl <- StructTS(Nile, "level")
out$level_calls <- cap(summ(calls(tsdiag(fl))))
out$level_lb <- list(p = lb(fl$residuals, 10))
out$bad_obj <- cap(tsdiag(lm(1:5 ~ c(1, 3, 2, 5, 4))))
out$ar_obj <- cap(tsdiag(ar(lh)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
