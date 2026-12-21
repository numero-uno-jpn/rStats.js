# 1.35.1 P3b: R's values for the regression tests of the nls and self-starting model fixes
# (test/check1351Fixes-p3b.test.ts). Public calls only.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) sprintf("%.17g", v)
set.seed(1351304)
n <- 20
x <- sort(round(runif(n, 0, 10), 3))
y <- round(5 * exp(-0.3 * x) + 1 + rnorm(n, 0, 0.1), 3)
yl <- round(10 / (1 + exp((5 - x) / 1.2)) + rnorm(n, 0, 0.2), 3)
Asym <- 10; b2 <- 2; b3 <- 0.7
gz <- SSgompertz(c(1, 1.0000000420299999e+308), Asym, b2, b3)
Drop <- 9; lrc <- -2; pwr <- 1.5
wb <- SSweibull(c(1, NA, 3), Asym, Drop, lrc, pwr)
# a self-starting fit of the complete rows (what rStats.js's fit with the 7th response missing must give; R's own
# self-start with the NA row stops here: "step factor reduced below minFactor")
fa <- nls(y ~ SSlogis(x, Asym, xmid, scal), data = data.frame(x = x[-7], y = yl[-7]), control = list(tol = 1e-8, maxiter = 200))
# port with scaleOffset on data of small units (scaleOffset does not apply to port: ?nls)
ys <- y * 2^-20
fp <- nls(y ~ a * exp(-b * x) + cc, data = data.frame(x = x, y = ys), start = list(a = 4 * 2^-20, b = 0.2, cc = 0.5 * 2^-20),
  algorithm = "port", control = list(scaleOffset = 2, tol = 1e-10))
out <- list(data = list(x = num(x), y = num(y), yl = num(yl)),
  gompertz = list(value = num(as.vector(gz)), gradient = num(as.vector(t(attr(gz, "gradient"))))),
  weibull = list(value = num(as.vector(wb)), gradient = num(as.vector(t(attr(wb, "gradient"))))),
  selfStartNa = list(coefficients = num(coef(fa)), names = names(coef(fa))),
  portOffset = list(coefficients = num(coef(fp)), deviance = num(deviance(fp))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
