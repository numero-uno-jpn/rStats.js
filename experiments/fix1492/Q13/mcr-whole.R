library(mcr)
x <- c(55,51,55,56,50,53,57,55,57,54,56,58,52,51,52,54,52,53,53,58,52,51,54,51,57,54,52,53,55,52)
y <- c(59,53,59,59,54,56,62,59,60,57,60,61,55,55,57,58,56,57,56,60,56,54,56,54,62,57,54,55,57,55)
x2 <- c(5,11,3,6,3,1,9,4,5,8,8,8,5,9,1,3,1,10,4,7,9,3,4,7,3,10,2,4,6,10)
y2 <- c(5,11,3,5,3,2,9,4,5,8,8,8,5,10,1,4,1,10,4,7,9,4,4,6,3,11,2,4,5,10)
set.seed(1)
v <- 50 + 8 * runif(30); x3 <- round(v); y3 <- round(3 + v + 0.5 * rnorm(30))
cat("x3", x3, "\ny3", y3, "\n")
for (m in c("PBequi", "TS")) for (k in 1:3) for (u in c(1, 0.1)) {
  a <- list(x, x2, x3)[[k]] * u; b <- list(y, y2, y3)[[k]] * u
  r <- tryCatch(mcreg(a, b, method.reg = m, method.ci = "analytical", na.rm = TRUE), error = function(e) conditionMessage(e))
  cat(m, "data", k, "unit", u, "\n")
  if (is.character(r)) print(r) else print(getCoefficients(r), digits = 10)
}
