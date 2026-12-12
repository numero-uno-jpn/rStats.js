# F4: R's messages for empty input (the functions whose rStats.js version failed with an engine error on empty input,
# experiments/debug144-log.md "内部の落ち方"). Public calls only.
suppressPackageStartupMessages({ library(betareg); library(metafor); library(netmeta); library(quantreg); library(tseries); library(forecast) })
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) { cat("VALUE: "); str(r, max.level = 1, give.attr = FALSE) }
}
show("cov 0x2 matrix", cov(matrix(numeric(0), 0, 2)))
show("cor 0x2 matrix", cor(matrix(numeric(0), 0, 2)))
show("cov 0x0 matrix", cov(matrix(numeric(0), 0, 0)))
show("cov(numeric(0), numeric(0))", cov(numeric(0), numeric(0)))
show("netmeta empty", netmeta(numeric(0), numeric(0), character(0), character(0), character(0)))
show("discomb empty", discomb(numeric(0), numeric(0), character(0), character(0), character(0)))
d0 <- data.frame(y = numeric(0), x = numeric(0))
show("betareg empty", betareg(y ~ x, data = d0))
show("rq empty", rq(y ~ x, data = d0))
show("rma.mv empty", rma.mv(numeric(0), numeric(0)))
show("rma.mv empty with mods", rma.mv(yi, V, mods = ~ x, data = data.frame(yi = numeric(0), V = numeric(0), x = numeric(0))))
show("rma.glmm empty", rma.glmm(measure = "OR", ai = numeric(0), bi = numeric(0), ci = numeric(0), di = numeric(0)))
show("manova empty", manova(cbind(y1, y2) ~ g, data = data.frame(y1 = numeric(0), y2 = numeric(0), g = factor(character(0)))))
show("arima empty", arima(numeric(0), order = c(1, 0, 0)))
show("terasvirta empty", terasvirta.test(numeric(0)))
show("interpSpline empty", splines::interpSpline(numeric(0), numeric(0)))
show("predict bs-spline empty newdata", predict(splines::interpSpline(1:6, c(1, 3, 2, 5, 4, 6)), numeric(0)))
show("arima order numeric(0)", arima(lh, order = numeric(0)))
show("arima order c(1, 0)", arima(lh, order = c(1, 0)))
show("arima order c(-1, 0, 0)", arima(lh, order = c(-1, 0, 0)))
show("arima order c(1.5, 0, 0)", arima(lh, order = c(1.5, 0, 0)))
show("arima seasonal order numeric(0)", arima(lh, order = c(1, 0, 0), seasonal = list(order = numeric(0), period = 4)))
