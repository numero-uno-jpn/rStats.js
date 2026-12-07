# 1.35.1 P3 mixed post-fit probe 2: lmerTest's contest with a rank-deficient L and a right-hand side. A consistent
# hypothesis written twice (L = rbind(l, l), rhs = c(r, r)) must give the F test of l'beta = r alone (rank 1). Public
# calls only.
suppressPackageStartupMessages(library(lmerTest))
set.seed(2)
D <- data.frame(S = rep(sprintf("s%02d", 1:6), each = 5), x = round(rnorm(30), 3))
D$y <- round(5 + D$x + rep(rnorm(6), each = 5) + rnorm(30), 3)
m <- lmer(y ~ x + (1 | S), data = D)
b <- fixef(m); V <- as.matrix(vcov(m))
for (r in c(0, 2)) {
  cat("rhs", r, "\n")
  one <- contest(m, c(1, 0), rhs = r)
  two <- contest(m, rbind(c(1, 0), c(1, 0)), rhs = c(r, r))
  cat("  one row F:", one[["F value"]], " the row twice F:", two[["F value"]], " NumDF:", two$NumDF, "\n")
  cat("  by hand (b1 - r)^2 / V11:", (b[1] - r)^2 / V[1, 1], "\n")
  cat("  (sqrt(2) b1 - r)^2 / (2 V11):", (sqrt(2) * b[1] - r)^2 / (2 * V[1, 1]), "\n")
}
cat("full rank, two rows, rhs c(1, 2):\n")
fr <- contest(m, rbind(c(1, 0), c(0, 1)), rhs = c(1, 2))
d <- b - c(1, 2)
cat("  F:", fr[["F value"]], " by hand:", drop(t(d) %*% solve(V) %*% d) / 2, "\n")
cat("joint = FALSE with two rows and two rhs:\n")
print(try(contest(m, rbind(c(1, 0), c(0, 1)), rhs = c(1, 2), joint = FALSE)))
