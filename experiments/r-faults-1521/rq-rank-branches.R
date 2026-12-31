suppressMessages(library(quantreg))
set.seed(77)
f <- function(v) paste(ifelse(abs(v) > 1e300, sign(v) * 9e99, signif(v, 15)), collapse = ",")
for (i in 1:3000) {
  n <- sample(8:40, 1); tau <- sample(c(.1, .25, .5, .75, .9), 1); kind <- i %% 4; k <- sample(2:4, 1)
  g <- rep_len(seq_len(k), n)[sample(n)]; x <- if (kind == 3) sample(1:4, n, TRUE) else rnorm(n)
  y <- round(rnorm(n, 0, 3) + g, 5) 
  X <- switch(kind + 1, cbind(1, outer(g, 2:k, "==") + 0), cbind(1, outer(g, 2:k, "==") + 0, x), cbind(1, x, outer(g, 2:k, "==") + 0, x * (outer(g, 2:k, "=="))), cbind(1, x))
  if (qr(X)$rank < ncol(X) || n - ncol(X) < 2) next
  r <- try(suppressWarnings(rq.fit.br(X, y, tau = tau, ci = TRUE, alpha = .1))$coefficients, silent = TRUE)
  if (inherits(r, "try-error")) next
  cat(i, kind, tau, ncol(X), f(as.vector(t(X))), f(y), f(r[, 1]), f(r[, 2]), f(r[, 3]), "\n", sep = "|")
}
