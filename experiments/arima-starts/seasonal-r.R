# R's arima on the series of seasonal-again.ts: by its defaults, and its likelihood at the estimates of rStats.js (all fixed)
d <- read.csv("/w/data.csv"); k <- read.csv("/w/coef.csv"); s <- split(d, d$id); b <- split(k$value, k$id)
r <- as.data.frame(t(sapply(names(s), function(i) {
  e <- s[[i]]; o <- c(e$p[1], e$d[1], e$q[1]); so <- list(order = c(e$P[1], e$D[1], e$Q[1]), period = e$period[1])
  own <- tryCatch(suppressWarnings(arima(e$y, order = o, seasonal = so)$loglik), error = function(x) NA)
  at <- tryCatch(suppressWarnings(arima(e$y, order = o, seasonal = so, fixed = b[[i]], transform.pars = FALSE, method = "ML")$loglik), error = function(x) NA)
  c(own = own, at = at, old = e$old[1], now = e$now[1])
})))
cat("series", nrow(r), "R errors", sum(is.na(r$own)), "\n")
f <- r[!is.na(r$own), ]
for (n in c("old", "now")) cat(n, ": R higher by .01", sum(f$own > f[[n]] + 0.01), "within .01", sum(abs(f$own - f[[n]]) <= 0.01), "R lower", sum(f$own < f[[n]] - 0.01), "\n")
g <- r[!is.na(r$at), ]; w <- abs(g$at - g$now)
cat("R's likelihood at the estimates:", nrow(g), "series, errors", sum(is.na(r$at)), "; differences above .01:", sum(w > 0.01), "largest", signif(max(w), 3), "\n")
h <- r[r$now > r$old + 0.01 & !is.na(r$at), ]
cat("raised", nrow(h), ": R's likelihood there is above R's own fit", sum(h$at > h$own + 0.005, na.rm = TRUE), "largest difference from ours", signif(max(abs(h$at - h$now)), 3), "\n")
print(r[which(r$own > r$now + 0.01), ], digits = 8)
