suppressMessages(library(geepack))
set.seed(3)
K <- 12
d <- data.frame(id = rep(1:K, each = 4), t = rep(1:4, K))
d$x <- round(rnorm(nrow(d)), 3)
u <- rep(rnorm(K, sd = 0.7), each = 4)
d$y <- round(1 + 0.5 * d$x + u + rnorm(nrow(d)), 3)
d$b <- rbinom(nrow(d), 1, plogis(0.3 * d$x + u))
for (spec in list(list("y ~ x", gaussian, "exchangeable"), list("b ~ x", binomial, "exchangeable"), list("y ~ x", gaussian, "independence"))) {
  f <- spec[[1]]; fam <- spec[[2]]; cs <- spec[[3]]
  cat("==", f, cs, "\n")
  fits <- lapply(c("san.se", "jack", "j1s", "fij"), function(s) geeglm(as.formula(f), id = id, data = d, family = fam, corstr = cs, std.err = s, control = geese.control(epsilon = 1e-10, maxit = 100)))
  names(fits) <- c("san.se", "jack", "j1s", "fij")
  for (nm in names(fits)) cat(nm, "se:", format(summary(fits[[nm]])$coefficients[, 2], digits = 12), " vcov11:", format(vcov(fits[[nm]])[1,1], digits = 12), "\n")
  b0 <- coef(fits$san.se)
  # candidate: full leave-one-cluster-out refit
  bi <- t(sapply(1:K, function(k) coef(geeglm(as.formula(f), id = id, data = d[d$id != k, ], family = fam, corstr = cs, control = geese.control(epsilon = 1e-10, maxit = 100)))))
  cat("cand FIJ mean-centered (K-1)/K:", format(sqrt(diag((K-1)/K * crossprod(sweep(bi, 2, colMeans(bi))))), digits = 12), "\n")
  cat("cand FIJ around estimate (K-1)/K:", format(sqrt(diag((K-1)/K * crossprod(sweep(bi, 2, b0)))), digits = 12), "\n")
  # one-step from the full estimate, other parameters re-estimated
  b1 <- t(sapply(1:K, function(k) { g <- geese(as.formula(f), id = id, data = d[d$id != k, ], family = fam, corstr = cs, b = b0, control = geese.control(maxit = 1, epsilon = 1e-10)); g$beta }))
  cat("cand 1-step mean-centered (K-1)/K:", format(sqrt(diag((K-1)/K * crossprod(sweep(b1, 2, colMeans(b1))))), digits = 12), "\n")
  cat("cand 1-step around est (K-1)/K:", format(sqrt(diag((K-1)/K * crossprod(sweep(b1, 2, b0)))), digits = 12), "\n")
}
