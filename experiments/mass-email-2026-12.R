# Reproduction of the six points of the e-mail "MASS 7.3-66: theta.ml/theta.md/theta.mm, negative.binomial and lda"
# (R 4.6.2, MASS 7.3-66). Run top to bottom in a fresh R session.
library(MASS)

## 1. theta.ml() leaves the maximum of the likelihood (R071)
d1 <- data.frame(y = c(1, NA, 0, 3, 14), x = c(1.519, -0.933, 0.44, 1.394, 0.27))
f1 <- glm(y ~ x, poisson, d1, control = glm.control(epsilon = 1e-12, maxit = 500))
t1 <- theta.ml(f1, limit = 100, eps = 1e-12)
c(theta = as.numeric(t1), SE = attr(t1, "SE"))
ll <- function(th) sum(dnbinom(f1$y, size = th, mu = fitted(f1), log = TRUE))
c(loglik_at_returned = ll(as.numeric(t1)), loglik_at_0.904 = ll(0.9042))
optimize(ll, c(0.01, 100), maximum = TRUE)$maximum
sapply(2:7, function(k) suppressWarnings(as.numeric(theta.ml(f1, limit = k, eps = 1e-12))))

## 2. theta.ml(), theta.md(), theta.mm() ignore the prior weights of a fitted model (R072)
set.seed(1)
d2 <- data.frame(x = round(rnorm(40), 3), w = round(runif(40, 0.2, 3), 3))
d2$y <- rnbinom(40, size = 0.3, mu = exp(1 + 0.5 * d2$x))
nb2 <- glm.nb(y ~ x, d2, weights = w)
c(glm.nb_theta = nb2$theta, theta.ml_of_fit = as.numeric(theta.ml(nb2)),
  with_weights = as.numeric(theta.ml(nb2$y, fitted(nb2), sum(d2$w), d2$w)))

## 3. theta.md() returns 0 when the deviance stays below dfr (R073)
x3 <- seq(-1.5, 1.5, length.out = 40)
mu3 <- 3 * exp(0.3 * x3)
y3 <- rep(3, 40)
2 * sum(y3 * log(y3 / mu3) - (y3 - mu3))
theta.md(y3, mu3, dfr = 38)
sapply(1:7, function(k) suppressWarnings(as.numeric(theta.md(y3, mu3, dfr = 38, limit = k))))
theta.mm(y3, mu3, dfr = 38)

## 4. The deviance for responses between 0 and 1 (R075)
negative.binomial(2)$dev.resids(c(0.5, 0.2, 0.9, 1, 3), c(0.5, 0.2, 0.9, 1, 3), rep(1, 5))
d4 <- data.frame(y = c(0.5, 1.5, 0.2, 2.5, 4.5, 0.5))
sat4 <- glm(y ~ factor(seq_along(y)), negative.binomial(2), d4)
c(deviance = deviance(sat4), max_abs_y_minus_fitted = max(abs(d4$y - fitted(sat4))))

## 5. theta.ml(limit = 1) (R074)
tryCatch(theta.ml(quine$Days, rep(mean(quine$Days), nrow(quine)), limit = 1), error = function(e) conditionMessage(e))

## 6. lda on a matrix with na.omit (R076)
X6 <- cbind(a = c(1.2, 2.3, 3.1, 4.1, 5.0, 6.2, 7.1, 8.3, 9.0, 10.4), b = c(2.0, 1.9, 4.2, 3.1, 6.4, 5.3, 7.9, 6.4, 10.1, 8.8))
grp6 <- factor(rep(c("p", "q"), 5))
Xn6 <- replace(X6, 3, NA)
coef(lda(X6[-3, ], grp6[-3]))
coef(lda(grp ~ a + b, data = data.frame(Xn6, grp = grp6), na.action = na.omit))
tryCatch(lda(Xn6, grp6, na.action = na.omit), error = function(e) conditionMessage(e))
