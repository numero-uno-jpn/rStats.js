# RS7: enp.target with drop.square (two predictors: R refuses it with one)
set.seed(2); n <- 40; x1 <- runif(n); x2 <- runif(n); y <- x1 + x2^2 + rnorm(n, 0, .1)
s <- function(...) loess(y ~ x1 + x2, enp.target=5, ...)$pars$span
print(c(s(), s(drop.square="x1"), s(degree=1), s(parametric="x1"), s(degree=1, drop.square="x1")), digits=12)
# RS2: a gross outlier in the symmetric family
set.seed(3); x <- 1:100; y <- sin(x/10) + rnorm(100, 0, .1); clean <- loess(y ~ x, span=.3); y0 <- y
for (v in c(99999, 1e9, 9999)) for (sf in c("interpolate", "direct")) { y <- y0; y[51] <- v
  f <- loess(y ~ x, family="symmetric", span=.3, control=loess.control(surface=sf))
  print(c(v, max(abs(fitted(f) - fitted(clean))), fitted(f)[c(46, 51)])) }
# more than half of the residuals 0
x <- 1:30; y <- as.numeric(2*x); y[c(5, 17)] <- c(90, -40)
f <- loess(y ~ x, family="symmetric", span=.5, degree=1); print(fitted(f), digits=10)
f <- loess(y ~ x, family="symmetric", span=.2, degree=1); print(fitted(f), digits=10)
# dput of the first data, for the comparison
set.seed(3); print(sin(x/10)[1:3]); cat(format(y0, digits=17), sep=",\n")
