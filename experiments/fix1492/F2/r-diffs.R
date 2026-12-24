f <- splinefun(c(0, 1, 2, 3), c(0, 13, 15, 15), method = "monoH.FC")
print(f(0:3, 1)); print(f(c(1.5, 1.8, 1.9, 1.95, 2)), digits = 10)
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2
r <- optim(c(-1.2, 1), fr, method = "CG", control = list(maxit = 5))
cat(r$value, fr(r$par), "\n")
q <- function(x) (x - 3)^2
r <- optim(0, q, method = "CG", control = list(abstol = 5))
cat(r$par, r$value, q(r$par), "\n")
