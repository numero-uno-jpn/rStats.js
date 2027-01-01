# The last kinds of the runs of 2027-01-01
dat <- data.frame(y = c(11.2, 13.4, 10.5, 12.6, 14.1, 11.2, 12.6, 12.9, 10.5, 12.1, 13.8, 10.5, 11.5, 12.6, 12.2), groups = factor(rep(c("s0", "s1", "s2"), 5)))
print(tapply(dat$y, dat$groups, sort)); one <- free1way(y ~ groups, data = dat); print(coef(one)); print(sqrt(diag(vcov(one)))); print(logLik(one))
print(try(PMCMRplus::williamsTest(c(2, 2, 2, 3), factor(c("a", "b", "b", "c")))$statistic))
a <- c(9.9, 11.5, 10.1, 12.2, 12.2, 11.8, 9.9, 11.8, 12.1, 11.2, 12.2, 12.2, 12.9, 10.5, 12.9); b <- c(2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2, 2, 2, 2)
k <- suppressWarnings(polycor::polyserial(a, b, ML = TRUE, std.err = TRUE)); cat("rho", k$rho, "chisq", k$chisq, "df", k$df, "\n")
print(powerSurvEpi::powerEpi(X1 = rep(1, 10), X2 = c(2.1, 4.2, 1.9, 1.9, 3.9, 3.3, 1.5, 2.2, 2.1, 2.8), failureFlag = c(1, 1, 1, 1, 0, 1, 1, 1, 1, 1), n = 139, theta = 2, alpha = 0.09857))
