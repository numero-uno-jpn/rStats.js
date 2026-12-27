options(digits = 10)
lam <- function(x, g) { w <- x - apply(x, 2, function(v) ave(v, g)); min(eigen(cor(w), symmetric = TRUE, only.values = TRUE)$values) }
rank2 <- function(x, g) { w <- FALSE; withCallingHandlers(MASS::lda(x, g), warning = function(e) { w <<- TRUE; invokeRestart("muffleWarning") }); w }
for (s in 1:3) for (z in list(c(6,3), c(9,3), c(8,2), c(12,4), c(12,2), c(20,5), c(30,3), c(60,3))) {
  set.seed(100 * s + z[1]); n <- z[1]; k <- z[2]; g <- factor(rep(seq_len(k), length.out = n))
  a <- round(rnorm(n) * 3 + as.integer(g), 2); b <- round(rnorm(n) * 3 - as.integer(g), 2); e <- round(rnorm(n), 2)
  f <- function(u) cbind(a, b, a + b + e * 10^u)
  lo <- -7; hi <- 0; for (i in 1:40) { m <- (lo + hi) / 2; if (rank2(f(m), g)) lo <- m else hi <- m }
  l <- lam(f(hi), g); cat(n, k, "lambda/tol^2 at the edge", l / 1e-8, " (n-g)/(n-1)", (n - k) / (n - 1), "\n")
}
x <- cbind(c(20000,20000,30000,20000,30000,30000), c(129,145,143,149,149,163), c(20129.41,20145.52,30143.18,20149.59,30147.88,30164.01)); g <- factor(c("A","B","B","C","A","A"))
cat("example lambda/tol^2", lam(x, g) / 1e-8, "\n"); print(MASS::lda(x, g)$svd)
