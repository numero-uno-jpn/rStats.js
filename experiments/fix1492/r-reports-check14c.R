# Issue 14, second round: R086 with equal QR tolerances (glm uses min(1e-7, epsilon / 1000)); R094 with its warnings; R085, R089, R090, R128 on this version
cat(R.version.string, R.version$arch, "\n"); options(warn = 1)
d <- data.frame(year = c(2016,2022,2023,2018,2021,2019,2016,2015), month = c(2,7,3,1,12,9,9,5), day = c(18,17,18,2,7,21,4,1), y = c(0,9,8,4,7,5,6,3))
d$date <- 10000*d$year + 100*d$month + d$day; f <- y ~ year + month + day + date
s <- function(l, m) { cat(l, "rank", m$rank, ":", format(coef(m), digits = 4), "\n") }
s("lm tol 1e-7 (default)", lm(f, d)); s("lm tol 1e-11", lm(f, d, tol = 1e-11))
s("glm epsilon 1e-8 (default)", glm(f, data = d)); s("glm epsilon 1e-4: tol 1e-7", glm(f, data = d, control = glm.control(epsilon = 1e-4)))
set.seed(1); k <- c(glm = 0, lm7 = 0, lm11 = 0)
for (i in 1:100) { n <- 25; e <- data.frame(year = sample(2000:2023,n,TRUE), month = sample(1:12,n,TRUE), day = sample(1:28,n,TRUE), y = rnorm(n)); e$date <- 10000*e$year + 100*e$month + e$day
  k <- k + (c(glm(f, data = e)$rank, lm(f, e)$rank, lm(f, e, tol = 1e-11)$rank) != 4) }
cat("rank not 4 in 100 data sets:"); print(k)
cat("## R094\n"); x <- 1:30; y <- 2 * x; y[c(5, 17)] <- c(90, -40); w <- character(); m <- withCallingHandlers(loess(y ~ x, family = "symmetric", span = .2, degree = 1), warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }); print(fitted(m)[1:8]); print(table(w)[1:min(3, length(unique(w)))])
cat("## R085\n"); print(unname(poisson.test(c(11, 23), c(800, 3011), r = 2)$parameter))
cat("## R089\n"); L <- cbind(c(.8,.7,.75,.1,0,.2), c(0,.1,.2,.8,.7,.75)); Phi <- matrix(c(1,.5,.5,1), 2); S <- L %*% Phi %*% t(L); diag(S) <- 1
set.seed(2); X <- matrix(rnorm(6*300), 300) %*% chol(S); fa <- factanal(X, 2, rotation = "promax", scores = "regression"); Z <- scale(X); La <- fa$loadings[, ]; T <- fa$rotmat; Ph <- solve(t(T) %*% T); A <- Z %*% solve(fa$correlation, La)
print(c(as.given = max(abs(fa$scores - A)), with.Phi = max(abs(fa$scores - A %*% Ph)), phi12 = Ph[1, 2]))
cat("## R090\n"); h <- HoltWinters(AirPassengers, seasonal = "mult"); p <- predict(h, 1, prediction.interval = TRUE); print(c(half = unname(p[1, "upr"] - p[1, "fit"]), errors = qnorm(.975) * sd(residuals(h))))
cat("## R128\n"); x <- c(14, 17, 12, 19, 25, 21, 15, 30, 28, 11); y <- c(18, 24, 22, 31, 27, 29, 35, 20, 33, 26); for (u in c(1, 1e-6)) print(wilcox.test(x * u, y * u, conf.int = TRUE, exact = FALSE)$conf.int[1:2] / u)
