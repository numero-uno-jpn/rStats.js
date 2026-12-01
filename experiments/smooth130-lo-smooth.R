# 1.30.0 experiment 28: loess.smooth (the helper behind scatter.smooth): is it loess(span = 2/3, degree = 1, family = "symmetric") predicted on
# 50 equally spaced points (interpolate surface)?
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
x <- cars[[1]]; y <- cars[[2]]
sm_a <- loess.smooth(x, y)
g <- seq(min(x), max(x), length.out = 50)
f <- loess(y ~ x, data.frame(x = x, y = y), span = 2 / 3, degree = 1, family = "symmetric")
out$grid_diff <- max(abs(sm_a$x - g))
out$fit_diff <- max(abs(sm_a$y - num(predict(f, data.frame(x = g)))))
sm_b <- loess.smooth(x, y, span = 0.5, degree = 2, family = "gaussian", evaluation = 20)
f2 <- loess(y ~ x, data.frame(x = x, y = y), span = 0.5, degree = 2, family = "gaussian")
g2 <- seq(min(x), max(x), length.out = 20)
out$fit_diff2 <- max(abs(sm_b$y - num(predict(f2, data.frame(x = g2)))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
