# lme4: a glmer call that stops changes the offset column of the data it was given (met with given#2400000018)
d <- data.frame(
  x1 = c(6700000, 6300000, 9900000, 5200000, 3300000, 7000000, 8000000, 7300000, 8300000, 6900000, 8000000, 6500000, 7600000, 8000000, 8500000, 6000000, 9300000, 8600000, 10100000, 9700000, 8300000, 11700000, 6000000, 7800000),
  x2 = c(31.7, 46.6, 62.8, 40.5, 25.5, 55.4, 36.5, 50.9, 58.3, 48.9, 59.8, 54.8, 44.9, 49.2, 56.4, 47.7, 53.7, 51.3, 64.6, 68.5, 61.5, 63.6, 41.4, 46.9),
  g = c("low", "control", "mid", "control", "control", "high", "high", "control", "high", "mid", "low", "control", "mid", "low", "mid", "high", "low", "high", "control", "low", "mid", "high", "mid", "high"),
  h = c("A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"),
  id = c("s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16", "s17", "s17", "s17"),
  o = c(0.18, 0.31, 0.04, -0.11, -0.8, 0.77, 0.02, -0.34, 0.65, -0.04, 0.21, -0.64, -0.43, -0.07, 0.29, 0.15, -0.04, -0.49, -0.39, 0.1, -0.15, -0.62, -0.17, -0.78),
  w = c(2, 2, 3, 3, 2, 2, 1, 3, 2, 2, 1, 2, 2, 1, 2, 3, 2, 1, 1, 1, 3, 1, 3, 1),
  y = c(3, 2, 5, 1, 1, 7, 0, 2, 3, 1, 6, 0, 7, 5, 5, 2, 1, 2, 2, 2, 4, 5, 5, 2))
suppressMessages(library(lme4)); cat("lme4", as.character(packageVersion("lme4")), "\n")
d <- d[c("y", "x1", "id", "o")]; before <- unserialize(serialize(d, NULL)); d$z <- before$z <- (d$x1 - 7e6) / 1e6
fit <- function(fo, data) tryCatch(format(as.numeric(logLik(suppressWarnings(glmer(fo, data, family = poisson, offset = o)))), digits = 10), error = function(e) conditionMessage(e))
cat("z, first:", fit(y ~ z + (1 | id), d), "\n"); cat("columns unchanged:", mapply(identical, d, before), "\n")
cat("x1:", fit(y ~ x1 + (1 | id), d), "\n"); cat("columns unchanged:", mapply(identical, d, before), "\n")
cat("d$o before:", head(before$o), "\nd$o now:   ", head(d$o), "\n")
cat("z, again:", fit(y ~ z + (1 | id), d), "\n"); cat("z, on the copy made before:", fit(y ~ z + (1 | id), before), "\n")
d2 <- unserialize(serialize(before, NULL)); f <- glmer(y ~ z + (1 | id), d2, family = poisson, offset = o); cat("after a fit that succeeds, unchanged:", mapply(identical, d2, before), "\n")
d3 <- unserialize(serialize(before, NULL)); cat("offset() in the formula:", tryCatch(format(as.numeric(logLik(suppressWarnings(glmer(y ~ x1 + offset(o) + (1 | id), d3, family = poisson))))), error = function(e) conditionMessage(e)), "\n"); cat("unchanged:", mapply(identical, d3, before), "\n")
