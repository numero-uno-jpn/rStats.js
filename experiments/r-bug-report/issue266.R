writeLines('==== R041')
library(forecast)
y  <- WWWusage
f1 <- holt(y, h = 8, level = 95, initial = "simple", alpha = 0.8, beta = 0.3)
hw <- HoltWinters(y, alpha = 0.8, beta = 0.3, gamma = FALSE)
f2 <- predict(hw, 8, prediction.interval = TRUE)
# width of the interval relative to the width for h = 1
rel <- function(w) as.numeric(w / w[1])
theory <- function(b) sqrt(1 + c(0, cumsum((0.8 + b * 1:7)^2)))
round(rbind("holt, simple"                 = rel(f1$upper - f1$mean),
            "HoltWinters, same parameters" = rel(f2[, "upr"] - f2[, "fit"]),
            "theory, beta = 0.8 * 0.3"     = theory(0.8 * 0.3),
            "theory, beta = 0.3"           = theory(0.3)), 3)
max(abs(f1$mean - f2[, "fit"]))

# simulate the model of holt(), n = 100 plus 8 future values
sim <- function() {
  e <- rnorm(108); y <- e; l <- 10; b <- 0.3
  for (i in 1:108) { y[i] <- l + b + e[i]; b <- b + 0.5 * 0.3 * e[i]; l <- y[i] - 0.5 * e[i] }
  y
}
set.seed(1)
inside <- replicate(1000, { y <- sim()
  f <- holt(ts(y[1:100]), h = 8, level = 95, initial = "simple", alpha = 0.5, beta = 0.3)
  y[101:108] > f$lower & y[101:108] < f$upper })
round(rowMeans(inside), 3)

writeLines('==== D1252')
library(forecast)
# mean of the back-transformed values when the transformed forecast is N(-3, 0.1)
set.seed(1)
z <- rnorm(1e6, -3, sqrt(0.1))
for (lambda in c(0.5, 1.5)) print(c(
  lambda = lambda,
  no_adjustment = InvBoxCox(-3, lambda),
  biasadj = InvBoxCox(-3, lambda, biasadj = TRUE, fvar = 0.1),
  simulated = mean(InvBoxCox(z, lambda))))

writeLines('==== D1660')
library(forecast)
set.seed(1)
x <- ts(rnorm(100, mean = 50))
x[c(5, 20:50)] <- NA
fit <- ets(x, "ANN")
r <- residuals(fit)
n <- sum(!is.na(r))
sse <- sum(r^2, na.rm = TRUE)
c(sigma2 = fit$sigma2, divisor = sse / fit$sigma2, observations = n)
c("sse / (observations - 2)" = sse / (n - 2), "var(x)" = var(x, na.rm = TRUE))
# the number of observations used in the BIC, with 3 parameters
exp((fit$bic + 2 * fit$loglik) / 3)

print(R.version.string); print(packageVersion("forecast"))
