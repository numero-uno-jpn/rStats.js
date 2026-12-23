# The outside reader's answer to issue 14 (R itself), checked on the output of public calls
h <- function(s) cat("##", s, "\n"); options(warn = 1); cat(R.version.string, "\n")
h("R086 exact dependence of whole numbers: date = 10000 year + 100 month + day")
d <- data.frame(year = c(2016,2022,2023,2018,2021,2019,2016,2015), month = c(2,7,3,1,12,9,9,5), day = c(18,17,18,2,7,21,4,1), y = c(0,9,8,4,7,5,6,3))
d$date <- 10000*d$year + 100*d$month + d$day
for (f in c("lm", "glm")) { m <- do.call(f, list(y ~ year + month + day + date, data = d)); print(c(rank = m$rank)); print(coef(m), digits = 5) }
h("R087 one hypothesis, two forms"); set.seed(1); Y <- matrix(rnorm(48), 12) %*% matrix(c(1,.5,.2,0, 0,1,.4,.1, 0,0,1,.3, 0,0,0,1), 4)
C <- contr.helmert(4); C <- sweep(C, 2, sqrt(colSums(C^2)), "/")
print(c(mauchly.test(lm(Y ~ 1), X = ~1)$p.value, mauchly.test(lm(Y %*% C ~ 1))$p.value), digits = 10)
h("R088"); p <- prop.test(c(5, 10), c(10, 20), p = c(.5, .5)); print(c(p$statistic, p = p$p.value)); print(prop.test(5, 10, p = .5)$statistic)
h("R092"); f <- function(x) (x - 3)^2; r <- optim(0, f, method = "CG", control = list(abstol = 5)); print(c(par = r$par, value = r$value, f = f(r$par), conv = r$convergence))
fr <- function(x) 100 * (x[2] - x[1]^2)^2 + (1 - x[1])^2; r <- optim(c(-1.2, 1), fr, method = "CG", control = list(maxit = 5)); print(c(r$par, value = r$value, f = fr(r$par), conv = r$convergence))
h("R093 deltas against the operator from unit vectors")
n <- 40; x <- seq(0, 10, length.out = n); w <- rep(c(1, 4, 2, 3), 10); ct <- loess.control(surface = "direct", statistics = "exact")
L <- sapply(1:n, function(j) fitted(loess(as.numeric(1:n == j) ~ x, weights = w, span = .5, control = ct)))
m <- loess(sin(x) ~ x, weights = w, span = .5, control = ct); A <- diag(n) - L; B <- diag(sqrt(w)) %*% A %*% diag(1 / sqrt(w))
print(rbind(loess = c(m$one.delta, m$two.delta), plain = c(sum(A^2), sum((A %*% t(A))^2)), weighted = c(sum(B^2), sum((B %*% t(B))^2))), digits = 10)
set.seed(1); v <- replicate(400, loess(rnorm(n) / sqrt(w) ~ x, weights = w, span = .5, control = ct)$s^2); print(c(mean.s2 = mean(v), se = sd(v) / 20, expected.if.plain = sum(B^2) / sum(A^2)))
h("R094 a line with two outliers"); options(warn = -1); x <- 1:30; y <- 2 * x; y[c(5, 17)] <- c(90, -40)
print(fitted(loess(y ~ x, family = "symmetric", span = .2, degree = 1))[1:8], digits = 8); options(warn = 1)
h("R095"); g <- list(c(11,13,14,16,19), c(22,24,27,28,31), c(5,9,13,18,24)); print(c(fligner.test(g)$statistic, fligner.test(lapply(g, function(v) v / 10))$statistic, fligner.test(lapply(g, function(v) v / 8))$statistic))
q <- rbind(c(3,1,2), c(5,7,6), c(11,14,12), c(8,9,10), c(23,21,26)); print(c(quade.test(q)$statistic, quade.test(q / 10)$statistic, quade.test(q / 8)$statistic))
h("R096"); print(quade.test(matrix(rep(1:10, 3), 10))$p.value)
h("R097 type 1 at k/100 of 1:100 where the answer is not k"); k <- 1:99; for (t in 1:3) { a <- sapply(k, function(i) quantile(1:100, i / 100, type = t, names = FALSE)); print(k[a != if (t == 2) k + .5 else k]) }
print(quantile(1:100, 0.07, type = 1)); print(c(0.07 * 100 - 7, quantile(1:10, 3 * 0.2, type = 1)))
h("R098 one model, two units; the slope of g = a is not estimable")
y <- c(3.28, 1.054, 1.471, .041, .694, .789, .355, 2.921, .688, .483); x <- c(8.83, 6.01, 7.22, -6.12, -10.09, 2, .74, 7.28, 2.7, 3.29); g <- c("b","c","c","c","b","c","a","b","c","c")
for (u in c(1, 1e-3, 1e-5, 1e-6, 1e-9)) { e <- data.frame(y, x = x * u, g); ws <- "none"; p <- withCallingHandlers(predict(lm(y ~ x * g, e), data.frame(x = -1.2 * u, g = "a")), warning = function(c) { ws <<- "warning"; invokeRestart("muffleWarning") }); cat(u, p, ws, "\n") }
h("R099"); print(c(psmirnov(0.4, c(2, 3), z = c(1, 1, NA, 3, 4)), psmirnov(0.4, c(2, 3), z = c(1, 1, 2, 3, 4)), psmirnov(0.4, c(2, 3))))
