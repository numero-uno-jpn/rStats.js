suppressMessages(library(interactions))
n <- 60
d <- data.frame(X = sin(1:n * 1.7), W = cos(1:n * 2.3), C = sin(1:n * 0.9) + 5)
d$Y <- with(d, 1 + X + 0.5 * W + 0.7 * X * W + 0.3 * C + 0.4 * X * C + 1.3 * X + sin(1:n * 5.1) / 3)
d$wt <- rep(c(1, 3), length.out = n)
f <- lm(Y ~ X * W + X * C, d, weights = wt)
print(coef(f), digits = 14)
for (cen in list("all", "none")) {
  s <- sim_slopes(f, pred = X, modx = W, modx.values = c(0, 1), centered = cen, jnplot = FALSE)
  print(cen); print(s$slopes, digits = 14)
}
w <- d$wt / sum(d$wt)
print(c(wmean = sum(w * d$C), mean = mean(d$C), w2 = sum(d$wt^2 * d$C) / sum(d$wt^2)), digits = 14)
