# 1.35.1 P3 (p3l), NEW-reg-69, the third probe (the constant of the second: at n = 30 survreg aliased x2 = 2 x + nz e
# where the squared residual of x2 on (1, x) relative to sum(x2^2) fell below c * toler.chol, c between 0.027 and 0.085
# for toler.chol 1e-2, 1e-4 and 1e-8): the flip for n = 10, 30, 100 and 300 at toler.chol 1e-4, with equal weights of
# 2 at n = 30, and with x2 entered before x at n = 30. Public calls and their printed results only.
suppressPackageStartupMessages(library(AER))
flip <- function(n, w = NULL, first = FALSE, tc = 1e-4) {
  set.seed(13510692)
  x <- round(rnorm(n), 3); e <- round(rnorm(n), 3); y <- round(0.5 + x + rnorm(n), 3)
  out <- character(0)
  for (k in seq(-4, -36, by = -1)) {
    nz <- 10^(k / 8)
    x2 <- 2 * x + nz * e
    rel <- sum(lm.fit(cbind(1, x), x2)$residuals^2) / sum(x2^2)
    d <- data.frame(y = y, x = x, x2 = x2, w = if (is.null(w)) rep(1, n) else rep(w, n))
    fm <- if (first) y ~ x2 + x else y ~ x + x2
    f <- tryCatch(tobit(fm, data = d, weights = w, control = survreg.control(toler.chol = tc)), error = function(err) NULL, warning = function(w) NULL)
    st <- if (is.null(f)) "fail" else if (anyNA(coef(f))) "aliased" else "kept"
    out <- c(out, paste0(formatC(rel / tc, digits = 3, format = "g"), ":", st))
  }
  cat("n", n, "weights", if (is.null(w)) 1 else w, "x2 first", first, "| rel/tc:state", paste(out, collapse = " "), "\n")
}
for (n in c(10, 30, 100, 300)) flip(n)
flip(30, w = 2)
flip(30, first = TRUE)
flip(100, tc = 1e-2)
