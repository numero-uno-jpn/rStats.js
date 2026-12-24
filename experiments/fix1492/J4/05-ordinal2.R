# (data of 04) C7: the thresholds of a numeric nominal variable at 0 out of order; C1: clmm slopes far from 0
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
d$zm <- z - 50
show("clm nominal z - 50", { f <- clm(y ~ g, nominal = ~ zm, data = d); list(coef(f), f$logLik, f$convergence, f$Theta) })
show("its fitted probabilities", head(predict(clm(y ~ g, nominal = ~ zm, data = d))$fit, 3))
show("clm nominal z", head(predict(clm(y ~ g, nominal = ~ z, data = d))$fit, 3))
d$t <- rep(0:11, 20)
b <- rnorm(20, 0, .3)[s]
d$yt <- cut(.1 * d$t + b * d$t + u + rlogis(n), c(-Inf, -.5, .7, 1.8, Inf), labels = c("a", "b", "c", "d"), ordered_result = TRUE)
cat("DATAT", paste(as.integer(d$yt), collapse = ","), "\n")
g <- function(f) list(coef(f), f$logLik, f$ST, f$optRes$convergence, coef(summary(f)))
for (cc in c(0, 10, 200, 2015)) { d$tt <- d$t + cc; show(paste("clmm t +", cc), g(clmm(yt ~ tt + (tt | s), data = d))) }
