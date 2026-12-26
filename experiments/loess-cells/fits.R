# R's default (interpolated) loess for random designs with tied x: x, y, w, options, fitted values, predictions, warnings
set.seed(20261226); num <- function(v) paste(sprintf("%.17g", v), collapse = ",")
for (i in 1:4000) {
  n <- sample(10:120, 1); k <- sample(6:50, 1)
  x <- switch(sample(4, 1), sample(k, n, TRUE), round(rnorm(n, 100, k / 4)), round(rexp(n, 1 / k)), c(rep(sample(k, 1), n %/% 4), sample(k, n - n %/% 4, TRUE)))
  if (length(unique(x)) < 6) next
  y <- round(sin(x / k * 4) * 5 + rnorm(n), 2); w <- if (i %% 3) rep(1, n) else round(runif(n, .2, 2), 2)
  sp <- sample(c(.3, .5, .75, 1), 1); cell <- sample(c(.05, .1, .2, .2), 1); deg <- sample(1:2, 1); fam <- sample(c("gaussian", "symmetric"), 1); at <- seq(min(x), max(x), length.out = 7)
  warned <- 0
  f <- withCallingHandlers(tryCatch(loess(y ~ x, weights = w, span = sp, degree = deg, family = fam, control = loess.control(cell = cell)), error = function(e) NULL), warning = function(e) { warned <<- 1; invokeRestart("muffleWarning") })
  if (is.null(f)) next
  cat(sprintf('{"x":[%s],"y":[%s],"w":[%s],"span":%g,"cell":%g,"degree":%d,"family":"%s","fitted":[%s],"at":[%s],"pred":[%s],"warned":%d}\n', num(x), num(y), num(w), sp, cell, deg, fam, num(f$fitted), num(at), num(tryCatch(suppressWarnings(predict(f, data.frame(x = at))), error = function(e) rep(NA_real_, 7))), warned))
}
