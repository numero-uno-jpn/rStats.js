# 1.32.0 experiment 19: arima.sim: errors and messages, the default n.start (read from the 'start.innov is too short' error and from
# impulse probes), the output's ts attributes and length, how the burn-in and the integration are used
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) { w <- character(0); v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("error:", conditionMessage(e))), warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }); if (length(w)) list(value = v, warnings = w) else v }
out <- list()
# default n.start: ask for a start.innov that is too short and read the message
nstart <- function(model, n = 10) { r <- cap(arima.sim(model, n = n, innov = rep(0, n), start.innov = numeric(0))); r }
models <- list(ar05 = list(ar = 0.5), ar09 = list(ar = 0.9), ar099 = list(ar = 0.99), arm09 = list(ar = -0.9), ar0 = list(ar = 0.01), ar2 = list(ar = c(0.5, -0.3)), ar2cx = list(ar = c(0.8, -0.7)), ar3 = list(ar = c(0.5, 0.2, -0.1)),
  ma1 = list(ma = 0.5), ma2 = list(ma = c(0.5, 0.3)), ma3 = list(ma = c(0.5, 0.3, 0.2)), arma11 = list(ar = 0.6, ma = 0.3), arma21 = list(ar = c(0.5, -0.2), ma = 0.4), arma12 = list(ar = 0.7, ma = c(0.3, 0.1)), white = list(),
  ar0_9999 = list(ar = 0.9999), ar_tiny = list(ar = 1e-6), ar2_near = list(ar = c(1.9, -0.9005)), ar1_ma_big = list(ar = 0.3, ma = c(1, 1, 1, 1, 1)),
  ar_order = list(order = c(1, 0, 0), ar = 0.5), int1 = list(order = c(1, 1, 0), ar = 0.7), int2 = list(order = c(0, 2, 1), ma = 0.4), arima111 = list(order = c(1, 1, 1), ar = 0.5, ma = 0.3))
out$nstart_msgs <- lapply(models, nstart)
# the same with a series of start.innov lengths: does a longer vector change anything? (compare outputs for lengths 300 and 500)
cmp_len <- function(model, n = 10) { set.seed(1); si <- rnorm(600); inn <- rnorm(n); a <- cap(as.vector(arima.sim(model, n = n, innov = inn, start.innov = si[1:300]))); b <- cap(as.vector(arima.sim(model, n = n, innov = inn, start.innov = si[1:600]))); list(same = identical(a, b), a = a) }
out$cmp_len <- lapply(models[c("ar05", "ar09", "ma2", "arma11", "int1")], cmp_len)
# impulse probes: which start.innov entries matter? (n.start fixed explicitly and default)
impulse <- function(model, L, n.start = NA, n = 6) {
  eff <- lapply(1:L, function(j) { e <- numeric(L); e[j] <- 1; cap(as.vector(arima.sim(model, n = n, innov = rep(0, n), start.innov = e, n.start = n.start))) })
  eff
}
out$impulse_ar05_ns8 <- impulse(list(ar = 0.5), 12, n.start = 8)
out$impulse_ma2_ns8 <- impulse(list(ma = c(0.5, 0.3)), 12, n.start = 8)
out$impulse_arma11_ns8 <- impulse(list(ar = 0.6, ma = 0.3), 12, n.start = 8)
out$impulse_ar05_default <- impulse(list(ar = 0.5), 40)
out$impulse_ma1_default <- impulse(list(ma = 0.5), 12)
out$impulse_arma11_default <- impulse(list(ar = 0.6, ma = 0.3), 40)
# innov impulses: the response of the output to each innovation (MA part, AR part, integration)
resp <- function(model, n = 8, n.start = NA, L = 80) { lapply(1:n, function(j) { e <- numeric(n); e[j] <- 1; cap(as.vector(arima.sim(model, n = n, innov = e, start.innov = numeric(L), n.start = n.start))) }) }
out$resp_ar05 <- resp(list(ar = 0.5)); out$resp_ma2 <- resp(list(ma = c(0.5, 0.3))); out$resp_arma11 <- resp(list(ar = 0.6, ma = 0.3))
out$resp_int1 <- resp(list(order = c(1, 1, 0), ar = 0.5)); out$resp_int2 <- resp(list(order = c(0, 2, 0))); out$resp_int1ma <- resp(list(order = c(0, 1, 1), ma = 0.4))
out$resp_white <- resp(list())
# lengths and attributes
attrs <- function(model, n = 10) { set.seed(1); x <- arima.sim(model, n = n); list(len = length(x), tsp = tsp(x), cls = class(x), first = as.vector(x)[1:3]) }
out$attr_ar <- attrs(list(ar = 0.5)); out$attr_int1 <- attrs(list(order = c(1, 1, 0), ar = 0.5)); out$attr_int2 <- attrs(list(order = c(0, 2, 0))); out$attr_white <- attrs(list())
out$attr_n1 <- cap({ set.seed(1); x <- arima.sim(list(ar = 0.5), n = 1); list(len = length(x), tsp = tsp(x)) })
out$attr_n1_int <- cap({ set.seed(1); x <- arima.sim(list(order = c(0, 1, 0)), n = 1); list(len = length(x), tsp = tsp(x), v = as.vector(x)) })
# errors
out$err_nonstat <- cap(arima.sim(list(ar = 1.1), n = 10)); out$err_unitroot <- cap(arima.sim(list(ar = 1), n = 10)); out$err_nonstat2 <- cap(arima.sim(list(ar = c(0.5, 0.6)), n = 10))
out$err_nonstat_int <- cap(arima.sim(list(order = c(1, 1, 0), ar = 1.2), n = 10)); out$err_order_mismatch <- cap(arima.sim(list(order = c(2, 0, 0), ar = 0.5), n = 10))
out$err_order_mismatch_ma <- cap(arima.sim(list(order = c(0, 0, 2), ma = 0.5), n = 10)); out$err_order_noar <- cap(arima.sim(list(order = c(1, 0, 0)), n = 10))
out$err_order_ar_but_p0 <- cap(arima.sim(list(order = c(0, 0, 0), ar = 0.5), n = 10)); out$err_order_len <- cap(arima.sim(list(order = c(1, 0), ar = 0.5), n = 10))
out$err_n0 <- cap(arima.sim(list(ar = 0.5), n = 0)); out$err_nneg <- cap(arima.sim(list(ar = 0.5), n = -1)); out$err_nfrac <- cap({ set.seed(1); length(arima.sim(list(ar = 0.5), n = 5.7)) })
out$err_nNA <- cap(arima.sim(list(ar = 0.5), n = NA)); out$err_nvec <- cap(arima.sim(list(ar = 0.5), n = c(5, 6))); out$err_nmissing <- cap(arima.sim(list(ar = 0.5)))
out$err_model_vec <- cap(arima.sim(0.5, n = 10)); out$err_model_null <- cap(arima.sim(NULL, n = 10)); out$err_model_empty <- cap({ set.seed(1); as.vector(arima.sim(list(), n = 3)) })
out$err_model_named_wrong <- cap({ set.seed(1); as.vector(arima.sim(list(phi = 0.5), n = 3)) })
out$err_ar_NA <- cap(arima.sim(list(ar = NA), n = 10)); out$err_ma_NA <- cap(arima.sim(list(ma = NA), n = 10)); out$err_ar_Inf <- cap(arima.sim(list(ar = Inf), n = 10))
out$err_ma_noninvertible <- cap({ set.seed(1); as.vector(arima.sim(list(ma = 2), n = 4)) })
out$err_nstart_short <- cap(arima.sim(list(ar = 0.5), n = 10, n.start = 0)); out$err_nstart_short2 <- cap(arima.sim(list(ar = c(0.5, 0.2)), n = 10, n.start = 1)); out$err_nstart_eq <- cap({ set.seed(1); length(arima.sim(list(ar = c(0.5, 0.2)), n = 10, n.start = 2)) })
out$err_nstart_ma_short <- cap(arima.sim(list(ma = c(0.5, 0.2, 0.1)), n = 10, n.start = 2)); out$err_nstart_ma_eq <- cap({ set.seed(1); length(arima.sim(list(ma = c(0.5, 0.2, 0.1)), n = 10, n.start = 3)) })
out$err_nstart_neg <- cap(arima.sim(list(ar = 0.5), n = 10, n.start = -3)); out$err_nstart_frac <- cap({ set.seed(1); length(arima.sim(list(ar = 0.5), n = 10, n.start = 7.5)) })
out$err_startinnov_short <- cap(arima.sim(list(ar = 0.5), n = 10, n.start = 20, start.innov = rnorm(5)))
out$err_innov_short <- cap(arima.sim(list(ar = 0.5), n = 10, innov = rnorm(5), start.innov = rnorm(100)))
out$err_innov_long <- cap({ set.seed(1); length(arima.sim(list(ar = 0.5), n = 10, innov = rnorm(15), start.innov = rnorm(100))) })
out$err_innov_ts <- cap({ set.seed(1); x <- arima.sim(list(ar = 0.5), n = 10, innov = ts(rnorm(10), start = 1950), start.innov = rnorm(100)); list(tsp = tsp(x)) })
out$err_innov_NA <- cap(as.vector(arima.sim(list(ar = 0.5), n = 4, innov = c(1, NA, 1, 1), start.innov = numeric(50))))
out$err_randgen_wronglength <- cap(arima.sim(list(ar = 0.5), n = 10, rand.gen = function(n, ...) rnorm(n + 1)))
out$err_randgen_NULL_start <- cap({ set.seed(1); length(arima.sim(list(ar = 0.5), n = 10, rand.gen = function(n, ...) rep(1, n))) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
