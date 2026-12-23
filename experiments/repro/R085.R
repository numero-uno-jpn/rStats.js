x <- c(11, 23); T <- c(800, 3011); r <- 2
t <- poisson.test(x, T, r = r)
t$parameter
b <- binom.test(x[1], sum(x), p = r * T[1] / (r * T[1] + T[2]))
c(poisson.test = t$p.value, binom.test = b$p.value)
sum(x) * b$null.value
s <- poisson.test(rev(x), rev(T), r = 1 / r)
c(p1 = t$p.value, p2 = s$p.value)
c(t$parameter, s$parameter, sum = unname(t$parameter + s$parameter), total = sum(x))
R.version.string
