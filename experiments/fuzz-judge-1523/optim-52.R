# How often optim's L-BFGS-B ends with code 52 on smooth convex functions whose minimum it reaches
set.seed(5)
n <- 4000; codes <- integer(n); above <- numeric(n)
for (i in seq_len(n)) {
  a <- round(runif(1, 0.5, 3.5), 2); b <- round(runif(1, 0.5, 3.5), 2); m <- round(runif(2, -1, 1), 2)
  g <- function(p) exp(a * (p[1] - m[1])) - a * p[1] + exp(b * (p[2] - m[2])) - b * p[2]
  o <- optim(round(runif(2, -1, 1), 2), g, method = "L-BFGS-B")
  codes[i] <- o$convergence; above[i] <- o$value - g(m)
}
print(table(codes))
print(max(above[codes == 52], 0))
