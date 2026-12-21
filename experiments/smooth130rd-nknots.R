# smooth130rd item 3: the table of .nknots.smspl(n), n = 1..6000 (exported function, called), and a check against the
# actual fits (nk - 2 inner knots) for a set of n with distinct x and a fixed spar.
suppressPackageStartupMessages(library(jsonlite))
n <- 1:6000
tab <- vapply(n, function(k) as.numeric(.nknots.smspl(k)), 0)
chk <- list()
for (k in c(4, 5, 10, 30, 49, 50, 51, 60, 100, 150, 199, 200, 201, 400, 799, 800, 801, 1500, 3199, 3200, 3201, 4000)) {
  x <- (1:k)^1.01 / k; y <- sin(10 * x) + ((1:k) %% 7) / 10
  f <- smooth.spline(x, y, spar = 0.5)
  chk[[as.character(k)]] <- list(n = k, nk = f$fit$nk, table = tab[k])
}
cat(toJSON(list(table = tab, chk = chk), auto_unbox = TRUE, digits = NA, na = "string"))
