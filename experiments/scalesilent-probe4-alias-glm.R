# alias's complete values below 1e-12 and glm(poisson) on tiny counts, in R (scalesilent-log.md)
y <- c(1,3,2,5,4,6); x1 <- 1:6; x2 <- x1 * 1e-14; print(unclass(alias(lm(y ~ x1 + x2))$Complete)); x3 <- x1 * 1e14; print(unclass(alias(lm(y ~ x3 + x1))$Complete))
x <- 1:8; y <- c(2,3,1,5,4,6,8,7); for (e in c(0,-100,-600)) { f <- withCallingHandlers(glm(y*2^e ~ x, family=poisson), warning = function(w) { cat("warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }); cat(e, coef(f), f$iter, f$converged, "\n") }
