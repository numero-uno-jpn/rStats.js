suppressMessages(library(geepack))
ctl <- geese.control(epsilon = 1e-10, maxit = 100)
K <- 12; m <- 4
set.seed(3)
d <- data.frame(id = rep(1:K, each = m))
d$x <- round(rnorm(nrow(d)), 3)
u <- rep(rnorm(K, sd = 0.7), each = m)
d$y <- round(1 + 0.5 * d$x + u + rnorm(nrow(d)), 3)
for (cs in c("exchangeable", "ar1", "unstructured")) {
  fj <- geeglm(y ~ x, id = id, data = d, family = gaussian, corstr = cs, std.err = "jack", control = ctl)
  f1 <- geeglm(y ~ x, id = id, data = d, family = gaussian, corstr = cs, std.err = "j1s", control = ctl)
  ff <- geeglm(y ~ x, id = id, data = d, family = gaussian, corstr = cs, std.err = "fij", control = ctl)
  g <- fj$geese
  cat("==", cs, " alpha:", format(g$alpha, digits = 10), " scale:", format(g$gamma, digits = 10), "\n")
  cat("jack:", format(diag(vcov(fj)), digits = 10), " j1s:", format(diag(vcov(f1)), digits = 10), " fij:", format(diag(vcov(ff)), digits = 10), "\n")
  b <- coef(fj); phi <- as.numeric(g$gamma)
  Rm <- switch(cs, exchangeable = { a <- g$alpha; (1 - a) * diag(m) + a * matrix(1, m, m) },
               ar1 = { a <- g$alpha; a^abs(outer(1:m, 1:m, "-")) },
               unstructured = { a <- g$alpha; M <- diag(m); k <- 0; for (j in 1:(m-1)) for (i in (j+1):m) { k <- k + 1; M[i,j] <- M[j,i] <- a[k] }; M })
  Vi <- phi * Rm; Vinv <- solve(Vi)
  Xs <- lapply(1:K, function(k) cbind(1, d$x[d$id == k])); rs <- lapply(1:K, function(k) d$y[d$id == k] - Xs[[k]] %*% b)
  Hi <- lapply(1:K, function(k) t(Xs[[k]]) %*% Vinv %*% Xs[[k]]); Ui <- lapply(1:K, function(k) t(Xs[[k]]) %*% Vinv %*% rs[[k]])
  H <- Reduce("+", Hi)
  for (variant in c("loo", "full")) {
    del <- t(sapply(1:K, function(k) as.numeric(solve(if (variant == "loo") H - Hi[[k]] else H, Ui[[k]]))))  # beta_(i) - b = -(...)^-1 U_i * (-1)
    S <- crossprod(sweep(del, 2, colMeans(del)))
    cat(variant, " ratio jack/S:", format(diag(vcov(fj)) / diag(S), digits = 8), " j1s/S:", format(diag(vcov(f1)) / diag(S), digits = 8), "\n")
  }
}
