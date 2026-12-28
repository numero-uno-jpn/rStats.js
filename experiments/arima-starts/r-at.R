# R's likelihood at the estimates of src (coef.csv), every coefficient fixed; and lh's MA(2) without a mean
d <- read.csv("/w/data.csv"); k <- read.csv("/w/coef.csv")
at <- sapply(k$id, function(i) {
  s <- d[d$id == i, ]; b <- unlist(k[k$id == i, -(1:2)]); b <- b[!is.na(b)]
  tryCatch(as.numeric(logLik(suppressWarnings(arima(s$y, order = c(s$p[1], 0, s$q[1]), include.mean = s$mean[1] == 1, fixed = b, transform.pars = FALSE, method = "ML")))), error = function(e) NA)
})
cat("estimates", length(at), "R fails", sum(is.na(at)), "largest difference of the log-likelihoods", max(abs(at - k$now), na.rm = TRUE), "\n")
a <- arima(lh, order = c(0, 0, 2), include.mean = FALSE); b <- arima(lh, order = c(0, 0, 2), include.mean = FALSE, init = c(1.19, 0.99), method = "ML")
cat("lh MA(2):", logLik(a), coef(a), "| from (1.19, .99):", logLik(b), coef(b), "\n")
