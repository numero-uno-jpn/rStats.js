# Block J8, descriptive D1: factanal(rotation = "promax", scores = "regression") against Thomson's scores with and
# without the factor correlations; the mean squared error against simulated factors
options(digits = 6)
set.seed(1)
n <- 5000
f <- matrix(rnorm(2 * n), n) %*% chol(matrix(c(1, .5, .5, 1), 2))
L <- cbind(c(.7, .7, .7, .7, 0, 0, 0, 0), c(0, 0, 0, 0, .7, .7, .7, .7))
x <- f %*% t(L) + matrix(rnorm(8 * n), n) * sqrt(1 - .49)
fa <- factanal(x, 2, rotation = "promax", scores = "regression")
b <- factanal(x, 2, rotation = "promax", scores = "Bartlett")$scores
z <- scale(x); U <- fa$rotmat; Phi <- solve(t(U) %*% U)
plain <- z %*% solve(cor(x), matrix(fa$loadings, 8)); thomson <- plain %*% Phi
cat("Phi", Phi, "\n")
cat("R less z S^-1 L:", max(abs(fa$scores - plain)), "  less z S^-1 L Phi:", max(abs(fa$scores - thomson)), "\n")
mse <- function(s) { k <- if (abs(cor(s[, 1], f[, 1])) > abs(cor(s[, 1], f[, 2]))) 1:2 else 2:1; g <- f[, k]; s <- s %*% diag(sign(diag(cor(s, g)))); mean((s - g)^2) }
cat("mean squared error: R", mse(fa$scores), " with Phi", mse(thomson), " Bartlett", mse(b), "\n")
cat("correlation of the two score columns: R", cor(fa$scores)[1, 2], " with Phi", cor(thomson)[1, 2], "\n")
u0 <- factanal(x, 2, rotation = "none", scores = "regression")$scores
cat("R less the unrotated scores turned by U^-T:", max(abs(fa$scores - u0 %*% t(solve(U)))), "\n")
