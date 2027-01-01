# effectsize's limits beside the root of pf in the noncentrality (the definition), and fisher.test's upper limit beside the
# root of the noncentral hypergeometric tail
one <- function(d, what, level, side) {
  a <- aov(reformulate(setdiff(names(d), "y"), "y"), data = d); s <- summary(a)[[1]]; k <- nrow(s); df1 <- s[1, 1]; df2 <- s[k, 1]; ms <- s[k, 3]; ss <- s[1, 2]; sse <- s[k, 2]; n <- nrow(d)
  est <- if (what == "omega") (ss - df1 * ms) / (ss + (n - df1) * ms) else (ss - df1 * ms) / (ss + sse)
  q <- (est / df1) / ((1 - est) / df2); p <- if (side == "two.sided") (1 + level) / 2 else level
  ncp <- uniroot(function(l) pf(q, df1, df2, l) - p, c(0, 500), tol = 1e-12)$root
  cat(what, "estimate", format(est, digits = 10), "lower by definition", format(ncp / (ncp + df1 + df2 + 1), digits = 10), "or", format(ncp / (ncp + df2), digits = 10), "\n")
  e <- if (what == "omega") effectsize::omega_squared(a, ci = level, alternative = side, verbose = FALSE) else effectsize::epsilon_squared(a, ci = level, alternative = side, verbose = FALSE)
  cat("effectsize", format(c(e[[2]][1], e$CI_low[1]), digits = 10), "\n")
}
one(data.frame(x1 = c(5.43, 4.14, 5.84, 5.75, 4.33, 6.07, 4.39, 5.2, 3.46, 6.62, 4.23, 4.45, 4.4, 3.91, 6.98, 6.77, 4.62), x2 = c(21.6, 18.6, 23, 21.2, 21.1, 22.5, 21.1, 29.2, 28.7, 30.1, 23.4, 23.2, 25.3, 16.2, 23.4, 27.2, 25.4), g = c("drug", "drug", "drug", "placebo", "drug2", "placebo", "placebo", "drug2", "placebo", "drug2", "drug2", "placebo", "drug2", "drug2", "drug", "drug2", "placebo"), y = c(23.2, 20.4, 21.6, 22.8, 18.3, 21.3, 21.2, 19.2, 17.1, 21.1, 21.6, 23.1, 18.2, 17.2, 25.8, 21.4, 16.9)), "omega", 0.95, "two.sided")
one(data.frame(x1 = c(0.81, 0.78, 0.8, 0.7, 0.5, 1.33, 0.48, 0.61, 0.84, 0.85, 0.45, 0.81, 1.15, 0.92, 0.98, 0.57, 0.62, 0.71, 0.44, 0.59, 0.8, 0.88, 0.8, 0.82, 0.76, 0.75, 0.98, 0.97, 1.1, 1.2, 0.92, 1.11, 0.36), g = c("yes", "unknown", "no", "other", "unknown", "yes", "no", "yes", "unknown", "unknown", "yes", "unknown", "other", "yes", "other", "no", "other", "yes", "unknown", "unknown", "yes", "no", "other", "other", "yes", "other", "no", "yes", "other", "unknown", "no", "other", "yes"), y = c(15.5, 13.2, 20.2, 22.3, 12.7, 22.7, 18.5, 21.5, 17.1, 17.3, 17.2, 20.8, 27.1, 23.3, 18.8, 17.2, 17.9, 21.2, 18.2, 16.6, 19.6, 21.2, 19.5, 17.9, 19.5, 20.3, 22.3, 21, 23.8, 18.9, 22.8, 21.8, 18.1)), "epsilon", 0.99, "greater")
m <- rbind(c(3, 1), c(30, 57)); f <- fisher.test(m, conf.level = 0.99); cat("fisher.test upper", format(f$conf.int[2], digits = 10), "\n")
x <- 3; u <- uniroot(function(l) { s <- 0:4; w <- exp(lchoose(33, s) + lchoose(58, 4 - s) + s * l); sum(w[s <= x]) / sum(w) - 0.005 }, c(0, 12), tol = 1e-13)$root; cat("by definition", format(exp(u), digits = 10), "\n")
