T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(withCallingHandlers(print(e, digits = 8), warning = function(w) { cat("warning:", substr(conditionMessage(w), 1, 110), "\n"); invokeRestart("muffleWarning") }), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
s <- function(d, k = sd(d$x1, na.rm = TRUE), m = 0) { d$x1 <- (d$x1 - m) / k; attr(d, "k") <- k; d }
for (k in c("ax", "ay", "az")) { d <- s(get(k), m = mean(get(k)$x1, na.rm = TRUE)); f <- arima(d$y, order = c(1, 0, 0), xreg = cbind(x1 = d$x1)); T(k, c(coef(f)[c(1, 3)] / c(1, attr(d, "k")), sqrt(diag(f$var.coef))[c(1, 3)] / c(1, attr(d, "k")))) }
T("aov", summary(aov(y ~ h + x1 + Error(id), s(av)))); 
d <- s(cn); f <- ordinal::clm(factor(y) ~ x1, nominal = ~ h, data = d); T("clm nominal", coef(summary(f))[, 1:2] / c(1, 1, 1, 1, attr(d, "k")))
d <- s(cf); f <- ordinal::clm(factor(y) ~ x1, scale = ~ h, link = "probit", data = d); T("clm scale", confint(f, type = "Wald")); T("k", attr(d, "k"))
d <- s(ga7); f <- lme4::glmer(y ~ x1 + (1 | id), d, binomial, nAGQ = 7); T("glmer AGQ", coef(summary(f))[, 1:2] / c(1, attr(d, "k")))
d <- s(po, m = mean(po$x1)); f <- MASS::polr(factor(y) ~ x1 + offset(o), d, Hess = TRUE); T("polr", c(coef(summary(f))[1, 1:2] / attr(d, "k"), dev = deviance(f))); T("polr as is", { f <- MASS::polr(factor(y) ~ x1 + offset(o), po, Hess = TRUE); deviance(f) })
d <- s(mw, 1e12); f <- nnet::multinom(factor(y) ~ x1, d, weights = w, trace = FALSE, reltol = 1e-14, maxit = 1000); T("multinom no decay", list(coef(f) , summary(f)$standard.errors, deviance(f)))
