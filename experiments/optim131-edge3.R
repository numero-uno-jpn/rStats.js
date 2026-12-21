# 1.31.0 edge cases (2026-12-01, session 52): getInitial of the ten self-starting models with x and y scaled, R's
# own limits (the data as rStats.js's probe: the noisy data of optim131-ss2 rebuilt after set.seed(11))
library(jsonlite)
set.seed(11)
sq <- function(a, b, n) seq(a, b, length.out = n)
x <- sq(0.5, 10, 15)
d <- list()
d$SSlogis <- list(f = y ~ SSlogis(x, Asym, xmid, scal), x = x, y = 10 / (1 + exp((5 - x) / 1.2)) + rnorm(15, sd = 0.15))
d$SSfpl <- list(f = y ~ SSfpl(x, A, B, xmid, scal), x = x, y = 1 + 8 / (1 + exp((5 - x) / 1.5)) + rnorm(15, sd = 0.1))
d$SSmicmen <- list(f = y ~ SSmicmen(x, Vm, K), x = x, y = 12 * x / (2.5 + x) + rnorm(15, sd = 0.1))
d$SSasymp <- list(f = y ~ SSasymp(x, Asym, R0, lrc), x = x, y = 3 + (-2 - 3) * exp(-exp(-1) * x) + rnorm(15, sd = 0.05))
d$SSasympOff <- list(f = y ~ SSasympOff(x, Asym, lrc, c0), x = x, y = 8 * (1 - exp(-exp(-0.5) * (x - 1))) + rnorm(15, sd = 0.08))
d$SSasympOrig <- list(f = y ~ SSasympOrig(x, Asym, lrc), x = x, y = 6 * (1 - exp(-exp(-1) * x)) + rnorm(15, sd = 0.08))
tb <- sq(0.25, 12, 20)
d$SSbiexp <- list(f = y ~ SSbiexp(x, A1, lrc1, A2, lrc2), x = tb, y = NULL)
d$SSgompertz <- list(f = y ~ SSgompertz(x, Asym, b2, b3), noXscale = TRUE, x = x, y = 7 * exp(-3 * 0.6^x) + rnorm(15, sd = 0.05))
d$SSweibull <- list(f = y ~ SSweibull(x, Asym, Drop, lrc, pwr), x = x, y = 10 - 8 * exp(-exp(-3) * x^2) + rnorm(15, sd = 0.08))
d$SSbiexp$y <- (4 * exp(-tb) + 1.5 * exp(-exp(-2) * tb)) * (1 + rnorm(20, sd = 0.01))
scales <- list(c(1, 1), c(1e8, 1), c(1, 1e8), c(1e-8, 1e-8), c(1e100, 1e-100), c(1e-100, 1e100), c(2^900, 1), c(1, 2^-900), c(1e300, 1))
out <- list()
for (nm in names(d)) for (cc in scales) {
  if (isTRUE(d[[nm]]$noXscale) && cc[1] != 1) next
  k <- paste0(nm, "_", format(cc[1]), "_", format(cc[2]))
  out[[k]] <- tryCatch(as.list(getInitial(d[[nm]]$f, data = data.frame(x = d[[nm]]$x * cc[1], y = d[[nm]]$y * cc[2]))),
    error = function(e) list(error = conditionMessage(e)))
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), na = "string"), "\n")
