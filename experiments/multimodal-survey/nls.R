# The data where nls of rStats.js 1.51.1 stopped at a higher sum of squares or with an error: R's self-starting fit, and R's fit from the
# estimates of rStats.js now
y <- read.csv("/w/nls-y.csv"); k <- read.csv("/w/nls-c.csv"); s <- split(y, y$id); b <- split(k, k$id)
f <- list(SSlogis = y ~ SSlogis(x, Asym, xmid, scal), SSfpl = y ~ SSfpl(x, A, B, xmid, scal), SSmicmen = y ~ SSmicmen(x, Vm, K), SSasymp = y ~ SSasymp(x, Asym, R0, lrc),
  SSgompertz = y ~ SSgompertz(x, Asym, b2, b3), SSweibull = y ~ SSweibull(x, Asym, Drop, lrc, pwr), SSbiexp = y ~ SSbiexp(x, A1, lrc1, A2, lrc2))
r <- do.call(rbind, lapply(names(b), function(i) {
  d <- s[[i]]; e <- b[[i]]; m <- f[[d$model[1]]]
  own <- tryCatch(deviance(nls(m, d)), error = function(x) NA)
  at <- tryCatch(deviance(nls(m, d, start = setNames(as.list(e$value), e$name), control = list(maxiter = 200, warnOnly = TRUE))), error = function(x) NA, warning = function(x) NA)
  data.frame(model = d$model[1], n = nrow(d), own = own, from_ours = at, ours = e$deviance[1], old = e$old[1])
}))
cat(nrow(r), "cases; R's own: error", sum(is.na(r$own)), ", above ours", sum(r$own > r$ours * 1.0001, na.rm = TRUE), ", the same", sum(abs(r$own / r$ours - 1) <= 1e-4, na.rm = TRUE), ", below", sum(r$own < r$ours * 0.9999, na.rm = TRUE), "\n")
cat("R from our estimates: the same", sum(abs(r$from_ours / r$ours - 1) < 1e-6, na.rm = TRUE), "error or warning", sum(is.na(r$from_ours)), "lower", sum(r$from_ours < r$ours * (1 - 1e-6), na.rm = TRUE), "\n")
print(r, digits = 6)
