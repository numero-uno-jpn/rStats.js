# 1.35.1 P3 (p3l), NEW-reg-69: what survreg's toler.chol does in AER's tobit (check1351-p3h-tobitprobe1 saw no effect
# of -1, 0, 0.5 and 2 on two independent columns). Here on columns aliased exactly or nearly (x2 = 2 x plus noise of
# 1e-12 to 1e-3 of x's spread), with x in its own units and times 1e-6, for toler.chol from -1 to 2: which coefficients
# are NA, the log-likelihood and the scale. Public calls and their printed results only.
suppressPackageStartupMessages(library(AER))
f17 <- function(v) paste(formatC(v, digits = 17, format = "g"), collapse = " ")
set.seed(13510691)
n <- 30
x <- round(rnorm(n), 3)
e <- round(rnorm(n), 3)
y <- round(0.5 + x + rnorm(n), 3)
cat("x", f17(x), "\n")
cat("e", f17(e), "\n")
cat("y", f17(y), "\n")
for (u in c(1, 1e-6)) for (nz in c(0, 1e-12, 1e-9, 1e-6, 1e-3)) for (tc in c(1e-10, -1, 0, 1e-12, 1e-6, 1e-3, 0.5, 2)) {
  d <- data.frame(y = y, x = x * u, x2 = (2 * x + nz * e) * u)
  r <- tryCatch({
    f <- tobit(y ~ x + x2, data = d, control = survreg.control(toler.chol = tc))
    paste("coef", f17(coef(f)), "loglik", f17(f$loglik[2]), "scale", f17(f$scale))
  }, error = function(err) paste("ERROR:", conditionMessage(err)), warning = function(w) paste("WARN:", conditionMessage(w)))
  cat("u", u, "noise", nz, "toler.chol", tc, ":", r, "\n")
}
