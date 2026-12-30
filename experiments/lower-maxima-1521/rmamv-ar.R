d <- data.frame(
  y = c(3.91, 4.27, 5.64, 7.09, 5.67, 6.44, 4.68, 5.18, 5.43, 5.38, 6.06, 7.07, 4.44, 4.84, 3.9, 4.44, 5.97, 4.31, 6.01, 5.99, 5.98, 3.68, 4.97, 5.36),
  v = c(0.0419, 0.7642, 0.3405, 0.337, 0.3207, 0.7017, 0.08327, 0.148, 0.04998, 0.08999, 0.04636, 0.187, 0.08097, 0.2033, 0.1519, 0.07349, 0.4006, 0.0119, 0.04633, 0.2325, 0.05926, 0.2077, 0.07054, 0.7832),
  f = c("s1", "s1", "s4", "s2", "s4", "s3", "s1", "s3", "s4", "s4", "s3", "s2", "s1", "s1", "s1", "s1", "s3", "s1", "s2", "s4", "s4", "s1", "s4", "s3"),
  h = c("t4", "t2", "t1", "t2", "t2", "t1", "t1", "t4", "t1", "t3", "t4", "t1", "t2", "t1", "t2", "t4", "t1", "t1", "t3", "t4", "t4", "t2", "t2", "t3"),
  id = c("r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8", "r9", "r10", "r11", "r12", "r13", "r14", "r15", "r16", "r17", "r18", "r19", "r20", "r21", "r22", "r23", "r24"),
  arm = c("a", "b", "b", "b", "a", "b", "b", "b", "a", "a", "a", "a", "b", "a", "b", "a", "b", "a", "a", "a", "a", "b", "b", "a"),
  time = c(1, 2, 1, 1, 2, 1, 3, 2, 3, 4, 3, 2, 4, 5, 6, 7, 4, 8, 3, 5, 6, 9, 7, 5),
  x = c(-0.1, 1, -0.3, -0.3, -1.1, -1.5, -0.9, 0.6, 0.6, -0.3, -1, 1.5, 2.2, 0.6, -0.2, 0.4, 0.1, 0.1, -2.1, 0, -0.3, 0.3, 0.6, -0.5))
P <- function(n, e) { cat("--", n, "\n"); tryCatch(print(suppressWarnings(e), digits = 11), error = function(e) cat("ERR", substr(conditionMessage(e), 1, 100), "\n")) }
library(metafor); k <- 1; g <- function(s, ...) { f <- rma.mv(y * k, v * k^2, random = list(~ time | f), struct = "AR", method = "REML", data = d, ...); P(paste("k", k, s), c(b = f$beta / k, se = f$se / k, tau2 = f$tau2 / k^2, s2 = f$sigma2 / k^2, rho = f$rho, QE = f$QE, ll = as.numeric(logLik(f)))) }
tryCatch(g("nlminb"), error = function(e) print(conditionMessage(e))); for (o in c("Nelder-Mead", "BFGS")) tryCatch(g(o, control = list(optimizer = "optim", optmethod = o, maxit = 20000, reltol = 1e-14)), error = function(e) print(conditionMessage(e)))

