# 1.35.0 mcrfix (experiments/feat135-mcrfix-log.md): mcr's analytical intervals of PBequi and TS on designed and
# random data, several alphas and both values of methodlarge; the estimates, SEs, limits and the "center of
# gravity" (@xmean). Only mcreg's output is used (no package code).
suppressPackageStartupMessages(library(mcr))
suppressPackageStartupMessages(library(jsonlite))
d <- list()
d$d10 <- list(x = c(1.2, 2.3, 3.1, 4.8, 5.0, 6.7, 7.1, 8.4, 9.9, 10.5), y = c(1.0, 2.6, 3.0, 5.1, 4.7, 7.2, 6.9, 8.9, 10.1, 11.3))
d$d11 <- list(x = c(d$d10$x, 12.2), y = c(d$d10$y, 12.0))
d$ties <- list(x = c(1, 2, 2, 3, 4, 4, 5, 6, 7, 8), y = c(1.1, 1.9, 2.4, 3.2, 3.9, 4.4, 5.3, 5.8, 7.4, 7.9))
d$neg <- list(x = c(1, 2, 3, 4, 5, 6, 7, 8), y = c(8.2, 7.1, 6.3, 4.8, 4.1, 3.2, 1.7, 1.1))
set.seed(1)
for (n in c(6, 7, 8, 9, 12, 15, 20, 30, 50)) {
  x <- round(runif(n, 1, 100), 2)
  y <- round(1.1 * x + 2 + rnorm(n, 0, 2 + 0.08 * x), 2)
  d[[paste0("r", n)]] <- list(x = x, y = y)
}
d$r20big <- list(x = d$r20$x, y = d$r20$y * 1000)
out <- list()
for (nm in names(d)) for (m in c("PBequi", "TS")) for (a in c(0.05, 0.1, 0.01, 0.3)) for (ml in c(TRUE, FALSE)) {
  if (ml == FALSE && a != 0.05) next
  r <- tryCatch(mcreg(d[[nm]]$x, d[[nm]]$y, method.reg = m, method.ci = "analytical", alpha = a, methodlarge = ml),
    error = function(e) conditionMessage(e))
  key <- paste(nm, m, a, ml)
  if (is.character(r)) out[[key]] <- list(error = r) else
    out[[key]] <- list(data = nm, method = m, alpha = a, methodlarge = ml, para = as.vector(r@para), xmean = r@xmean)
}
cat(toJSON(list(data = d, fits = out), digits = NA, auto_unbox = TRUE, na = "string"))
