# 1.47.0 completion, W1 (briefs/w147/completion-plan.ja.md): R's behaviour for the known defects left from earlier
# versions. Public calls and their printed values only.
show <- function(label, e) {
  cat("==", label, "\n")
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { cat("WARNING:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(err) { cat("ERROR:", conditionMessage(err), "\n"); NULL })
  if (!is.null(r)) print(r)
}
digits17 <- function(x) cat(format(x, digits = 17), "\n")

# 1. kmeans with a non-integer number of centres
set.seed(1)
x <- matrix(c(1, 1.2, 0.8, 5, 5.3, 4.9, 9, 9.1, 8.7, 1.1), ncol = 1)
show("kmeans centers 2.5", { set.seed(2); k <- kmeans(x, centers = 2.5); length(k$size) })
show("kmeans centers 2.9", { set.seed(2); k <- kmeans(x, centers = 2.9); length(k$size) })

# 2. metamean with sm MLN and a mean of 0
suppressPackageStartupMessages(library(meta))
show("metamean MLN, one mean 0", {
  m <- metamean(n = c(10, 12, 15, 9), mean = c(2.1, 0, 3.4, 2.8), sd = c(1, 0.8, 1.2, 1.1), sm = "MLN")
  c(k = m$k, k.all = m$k.all, TE = m$TE, TE.common = m$TE.common, TE.random = m$TE.random)
})

# 3. metagen with a missing TE and a missing seTE
show("metagen NA TE", {
  m <- metagen(TE = c(0.2, NA, 0.5, 0.1), seTE = c(0.1, 0.2, NA, 0.15))
  c(k = m$k, k.all = m$k.all, TE.common = m$TE.common, TE.random = m$TE.random)
})

# 4. glmnet multinomial: the intercepts and the coefficients
suppressPackageStartupMessages(library(glmnet))
X <- cbind(c(0.5, 1.2, -0.3, 2.1, 0.7, -1.1, 1.8, 0.2, -0.6, 1.4, 0.9, -0.2),
           c(1.0, -0.4, 0.8, 0.3, -1.2, 0.6, -0.7, 1.5, 0.1, -0.9, 0.4, 1.1))
y <- factor(c("a", "b", "c", "a", "b", "c", "a", "b", "c", "a", "b", "c"))
show("glmnet multinomial lambda 0.05", {
  f <- glmnet(X, y, family = "multinomial", lambda = 0.05)
  cf <- coef(f)
  out <- sapply(cf, function(m) as.numeric(m))
  out
})
show("glmnet multinomial lambda 0.05, sum of intercepts", {
  f <- glmnet(X, y, family = "multinomial", lambda = 0.05)
  sum(sapply(coef(f), function(m) as.numeric(m)[1]))
})

# 5. dnbinom far out
show("dnbinom(1e100, size = 1e300, mu = 1e100, log = TRUE)", digits17(dnbinom(1e100, size = 1e300, mu = 1e100, log = TRUE)))
show("dpois(1e100, 1e100, log = TRUE)", digits17(dpois(1e100, 1e100, log = TRUE)))

# 6. profile intervals of a Poisson glm with weights scaled by 1e-10 and 1e100
d6 <- data.frame(y = c(2, 3, 6, 7, 8, 9, 10, 12, 15), x = c(1, 2, 3, 4, 5, 6, 7, 8, 9))
for (s in c(1, 1e-10, 1e100)) {
  show(paste("poisson glm confint, weights x", s), {
    f <- glm(y ~ x, family = poisson, data = d6, weights = rep(s, 9))
    suppressMessages(confint(f))
  })
}
