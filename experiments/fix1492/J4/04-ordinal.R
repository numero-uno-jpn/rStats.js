# C2: two coefficients of one name; C3: clmm without an intercept; C7: clm with a numeric nominal variable far from 0;
# C1, C4: covariates far from 0
library(ordinal); library(MASS); library(nnet)
options(warn = 1)
show <- function(tag, e) { r <- tryCatch(e, error = function(x) paste("ERROR", conditionMessage(x))); cat("##", tag, "\n"); print(r, digits = 9) }
set.seed(5)
n <- 240; g <- factor(rep(1:3, length.out = n)); g2 <- round(rnorm(n), 2); z <- round(rnorm(n), 2); s <- factor(rep(1:20, each = 12))
u <- rnorm(20, 0, .8)[s]
e <- .8 * (g == "2") + .3 * (g == "3") + .6 * g2 + u + rlogis(n) * exp(.3 * z)
y <- cut(e, c(-Inf, -.5, .7, 1.8, Inf), labels = c("a", "b", "c", "d"), ordered_result = TRUE)
d <- data.frame(y, g, g2, z, s, z2 = z + 2000)
cat("DATA", paste(as.integer(y), collapse = ","), "|", paste(g2, collapse = ","), "|", paste(z, collapse = ","), "\n")
show("polr names", coef(polr(y ~ g + g2, d)))
show("polr predict", predict(polr(y ~ g + g2, d), d[1:2, ], type = "probs"))
show("clm names", coef(clm(y ~ g + g2, data = d)))
show("clm predict", predict(clm(y ~ g + g2, data = d), d[1:2, c("g", "g2")])$fit)
show("multinom names", colnames(coef(multinom(y ~ g + g2, d, trace = FALSE))))
cf <- function(f) list(coef = coef(f), logLik = f$logLik, conv = f$convergence, edf = f$edf, opt = f$optRes, msg = f$message)
show("clmm 0 + g", { f <- clmm(y ~ 0 + g + (1 | s), data = d); list(coef(f), f$logLik, f$edf, f$ST) })
show("clmm g", { f <- clmm(y ~ g + (1 | s), data = d); list(coef(f), f$logLik, f$edf, f$ST) })
show("clm nominal z", { f <- clm(y ~ g, nominal = ~ z, data = d); list(coef(f), f$logLik, f$convergence, f$Theta) })
show("clm nominal z2", { f <- clm(y ~ g, nominal = ~ z2, data = d); list(coef(f), f$logLik, f$convergence, f$Theta) })
show("clm scale z", { f <- clm(y ~ g, scale = ~ z, data = d); list(coef(f), f$logLik, f$convergence) })
show("clm scale z2", { f <- clm(y ~ g, scale = ~ z2, data = d); list(coef(f), f$logLik, f$convergence) })
