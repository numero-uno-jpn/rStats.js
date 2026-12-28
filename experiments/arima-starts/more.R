# arima with regressors, missing values or q > 3: R's fit, and R's likelihood at the estimates of rStats.js (all coefficients
# fixed): in.csv to out.csv; then LakeHuron, ARIMA(1,1,1) with a drift, from two starts
d <- read.csv("/work/in.csv", colClasses = c(coef = "character", y = "character", x = "character"))
num <- function(s) suppressWarnings(as.numeric(strsplit(s, " ")[[1]]))
value <- function(...) tryCatch(suppressWarnings(as.numeric(logLik(arima(...)))), error = function(e) NA)
one <- function(i) {
  y <- ts(num(d$y[i]), frequency = 4)
  x <- if (d$hasx[i] == 1) num(d$x[i]) else NULL
  o <- c(d$p[i], d$d[i], d$q[i])
  s <- list(order = c(d$P[i], d$D[i], d$Q[i]), period = 4)
  data.frame(id = d$id[i], js = d$js[i], r = value(y, order = o, seasonal = s, xreg = x),
    rAtJs = value(y, order = o, seasonal = s, xreg = x, fixed = num(d$coef[i]), transform.pars = FALSE, method = "ML"))
}
write.csv(do.call(rbind, lapply(seq_len(nrow(d)), one)), "/work/out.csv", row.names = FALSE)
drift <- seq_along(LakeHuron)
print(arima(LakeHuron, order = c(1, 1, 1), xreg = drift))
print(arima(LakeHuron, order = c(1, 1, 1), xreg = drift, init = c(0.7, -0.98, -0.02), method = "ML"))
