# A bootstrap replicate without a case (pROC), or with one x value only (mcr): does the interval come back?
low <- (0:36 * 7) %% 23; high <- c(20, 15, 22); r1 <- pROC::roc(controls = low, cases = high, quiet = TRUE)
for (type in c(TRUE, FALSE)) { set.seed(11); print(try(pROC::ci.thresholds(r1, thresholds = c(5, 12), boot.n = 200, boot.stratified = type, progress = "none"))) }
set.seed(11); print(try(pROC::ci.se(r1, specificities = 0.5, boot.n = 200, boot.stratified = FALSE, progress = "none")))
a <- c(2.19, 0.28, 2.19, 2.57, 1.67, 1.8, 2.19, 3.19, 1.26, 2.25); b <- c(0.684, 0.172, 0.39, 2.909, 0.642, 1.468, 1.309, 3.723, 1.512, 1.07)
for (k in c(5, 6)) for (n in c("quantile", "tBoot")) { cat("seed", k, n, "\n"); print(try(mcr::mcreg(a, b, method.reg = "LinReg", method.ci = "nestedbootstrap", method.bootstrap.ci = n, nsamples = 50, nnested = 10, rng.seed = k)@para)) }
