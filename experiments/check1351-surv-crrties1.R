# 1.35.1 P1 (third part): crr with tied failure times (fuzz1351-tests-surv case 358 shrinks to the axis ties alone: the
# coefficients agree, the log-likelihoods and the variance differ by 1e-3). Data without censoring (the censoring
# weights are 1): the Fine-Gray partial log-likelihood at R's coefficients by two rules for the ties, Breslow's (each
# failure of a time against the whole risk set) and one failure at a time (the risk set shrinking within a time), and
# the information by Breslow's rule (numerical second derivative of that log-likelihood). Public calls only.
suppressPackageStartupMessages(library(cmprsk))
set.seed(7)
n <- 14
ft <- round((rexp(n, 0.2) + 0.1) / 2) * 2
fs <- sample(1:2, n, TRUE); fs[1:2] <- c(1, 2)
x <- round(rnorm(n), 2)
f <- NULL
invisible(capture.output(f <- crr(ft, fs, cbind(x))))
b <- f$coef
cat("times", ft, "\n status", fs, "\n x", x, "\n")
cat(sprintf("R coef %.15g loglik %.15g loglik.null %.15g var %.15g\n", b, f$loglik, f$loglik.null, f$var))
# risk set of cause 1 at time t (no censoring): T >= t, or failed from cause 2 before t
ll <- function(b, rule) {
  s <- 0
  for (t in sort(unique(ft[fs == 1]))) {
    d <- which(ft == t & fs == 1)
    risk <- which(ft >= t | (fs == 2 & ft < t))
    den <- sum(exp(x[risk] * b))
    if (rule == "breslow") s <- s + sum(x[d] * b) - length(d) * log(den)
    else for (j in seq_along(d)) s <- s + x[d[j]] * b - log(den - if (j > 1) sum(exp(x[d[seq_len(j - 1)]] * b)) else 0)
  }
  s
}
for (rule in c("breslow", "sequential")) {
  h <- 1e-4
  info <- -(ll(b + h, rule) - 2 * ll(b, rule) + ll(b - h, rule)) / h^2
  cat(sprintf("%s: loglik at R's coef %.15g, at 0 %.15g, 1/information %.15g, score %.3g\n", rule, ll(b, rule), ll(0, rule), 1 / info, (ll(b + h, rule) - ll(b - h, rule)) / (2 * h)))
}
