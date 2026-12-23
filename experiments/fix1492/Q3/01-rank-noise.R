suppressMessages(library(quantreg))
# rank limits of tied data: as they are, in other orders of the rows, and with a noise of 1e-6 in y (how often each value)
f <- function(id, d, form, tau, alpha, j, k) {
  g <- function(d) suppressWarnings(summary(rq(form, tau = tau, data = d), se = "rank", alpha = alpha))$coefficients[j, 1 + k]
  set.seed(id)
  cat(id, "R", format(g(d), digits = 9), "orders", format(unique(round(replicate(30, g(d[sample(nrow(d)), ])), 5))), "\n")
  print(table(round(replicate(300, g(transform(d, y = y + 1e-6 * runif(nrow(d), -1, 1)))), 3)))
}
f(1, data.frame(x = c(4, 4, 1, 3, 3, 1, 3, 1), y = c(4, 6, 1, 7, 4, 3, 6, 2), z = c(1, 0, 1, 1, 1, 0, 0, 0)), y ~ x + z, 0.75, 0.1, 2, 2)
f(2, data.frame(x = c(3, 0, 0, 1, 1, 2, 0, 3, 0), y = c(6, 2, 1, 3, 1, 3, 2, 4, 0), z = c(0, 1, 0, 2, 1, 1, 1, 3, 1)), y ~ x + z, 0.5123, 0.2, 1, 2)
f(3, data.frame(x = c(7, 5, 5, 5, 6, 4, 4, 5, 7, 6, 1, 8, 2, 6, 3, 8, 6, 2, 5, 6), y = c(4, 2, 2, 2, 3, 0, 4, 4, 5, 6, 1, 7, 1, 1, 0, 3, 2, 3, 2, 4)), y ~ x, 0.5, 0.1, 2, 1)
f(4, data.frame(x = c(7, 5, 5, 5, 6, 4, 4, 5, 7, 6, 1, 8, 2, 6, 3, 8, 6, 2, 5, 6), y = c(4, 2, 2, 2, 3, 0, 4, 4, 5, 6, 1, 7, 1, 1, 0, 3, 2, 3, 2, 4)), y ~ x, 0.5, 0.1, 2, 2)
