# 1.35.1 P3 (p3l), NEW-reg-69, the second probe: where survreg's toler.chol starts to alias x2 = 2 x + nz e (the data of
# check1351-p3l-tobitprobe1): for toler.chol 1e-2, 1e-4 and 1e-8, nz on a grid of quarter decades, with the squared
# residual of x2 on (1, x) relative to sum(x2^2) and to sum((x2 - mean)^2) from lm.fit (the candidates of the pivot);
# and toler.chol from 0.25 to 4 on the independent columns (1, x, z), whose effect check1351-p3l-tobitprobe1 saw at 2
# only in the 9th digit. Public calls and their printed results only.
suppressPackageStartupMessages(library(AER))
f17 <- function(v) paste(formatC(v, digits = 17, format = "g"), collapse = " ")
set.seed(13510691)
n <- 30
x <- round(rnorm(n), 3)
e <- round(rnorm(n), 3)
y <- round(0.5 + x + rnorm(n), 3)
for (tc in c(1e-2, 1e-4, 1e-8)) for (k in seq(0, -24, by = -1)) {
  nz <- 10^(k / 4)
  x2 <- 2 * x + nz * e
  res <- lm.fit(cbind(1, x), x2)$residuals
  d <- data.frame(y = y, x = x, x2 = x2)
  r <- tryCatch({
    f <- tobit(y ~ x + x2, data = d, control = survreg.control(toler.chol = tc))
    if (is.na(coef(f)[3])) "aliased" else "kept"
  }, error = function(err) paste("ERROR:", conditionMessage(err)), warning = function(w) paste("WARN:", conditionMessage(w)))
  cat("tc", tc, "nz", formatC(nz, digits = 4, format = "g"), "rel.raw", formatC(sum(res^2) / sum(x2^2), digits = 4, format = "g"),
    "rel.centred", formatC(sum(res^2) / sum((x2 - mean(x2))^2), digits = 4, format = "g"), ":", r, "\n")
}
z <- round(runif(n), 3)
d <- data.frame(y = y, x = x, z = z)
for (tc in c(1e-10, 0.25, 0.5, 0.9, 0.99, 1, 1.01, 1.5, 2, 4)) {
  r <- tryCatch({
    f <- tobit(y ~ x + z, data = d, control = survreg.control(toler.chol = tc))
    paste("coef", f17(coef(f)), "loglik", f17(f$loglik[2]), "scale", f17(f$scale), "iter", f$iter, "var", f17(diag(vcov(f))))
  }, error = function(err) paste("ERROR:", conditionMessage(err)), warning = function(w) paste("WARN:", conditionMessage(w)))
  cat("independent toler.chol", tc, ":", r, "\n")
}
