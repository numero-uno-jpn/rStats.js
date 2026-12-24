suppressMessages({library(WeightIt)})
w <- c(5, NA, 3, 9, 1)
for (at in c(1, 2)) for (lower in c(FALSE, TRUE)) {
  cat("at", at, "lower", lower, ": ")
  print(tryCatch(as.numeric(trim(w, at = at, lower = lower)), error = function(e) conditionMessage(e)))
}
cat("quantile form: "); print(tryCatch(as.numeric(trim(w, at = .8)), error = function(e) conditionMessage(e)))
suppressMessages(library(interactions))
n <- 60
d <- data.frame(X = sin(1:n * 1.7), W = cos(1:n * 2.3), C = sin(1:n * 0.9) + 5, F = factor(rep(c("a", "b", "c"), length.out = n)))
d$Y <- with(d, 1 + X + 0.5 * W + 0.7 * X * W + 0.3 * C + 0.4 * X * C + as.numeric(F) * X * 0.5 + sin(1:n * 5.1) / 3)
d$wt <- rep(c(1, 3), length.out = n)
for (fm in list(Y ~ X * W + X * C, Y ~ X * W * C, Y ~ X * W + X * F)) {
  print(fm)
  s <- sim_slopes(lm(fm, d), pred = X, modx = W, jnplot = FALSE)
  print(s$slopes, digits = 12)
}
print("weighted fit")
s <- sim_slopes(lm(Y ~ X * W + X * C, d, weights = wt), pred = X, modx = W, jnplot = FALSE)
print(s$slopes, digits = 12); print(c(weighted.mean(d$C, d$wt), mean(d$C)), digits = 12)
