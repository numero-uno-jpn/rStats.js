# 1.42.0 (glm.nb), probe 3: the outside reader's account of theta.ml's and glm.nb's stopping
# (experiments/glmnb142-chatgpt-answer.md) checked against R's output. The iterations below are written here from that
# account in words and formulas (Newton steps on the score, the stopping rules); only public functions are called.
suppressMessages(library(MASS))
options(digits = 17, width = 200)
p <- function(label, x) cat(label, ":", format(unname(x), digits = 17), "\n")
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
sc <- function(t, y, mu, w) sum(w * (digamma(y + t) - digamma(t) + log(t) + 1 - log(t + mu) - (y + t) / (mu + t)))
inf <- function(t, y, mu, w) sum(w * (-trigamma(y + t) + trigamma(t) - 1 / t + 2 / (mu + t) - (y + t) / (mu + t)^2))
# the account: start n / sum w (y/mu - 1)^2; theta <- theta + score/information; stop when |step| <= eps or after
# limit - 1 steps; the SE from the information before the last step
# (`positive`: a guess added after the first run, where a step to a negative theta gave NaN: the absolute value of the step's result)
newton <- function(y, mu, w = rep(1, length(y)), n = sum(w), eps = .Machine$double.eps^0.25, limit = 10, positive = FALSE) {
  t0 <- n / sum(w * (y / mu - 1)^2); it <- 0; del <- 1; path <- t0; i <- NA
  while ((it <- it + 1) < limit && is.finite(del) && abs(del) > eps) { i <- inf(t0, y, mu, w); del <- sc(t0, y, mu, w) / i; t0 <- t0 + del; if (positive) t0 <- abs(t0); path <- c(path, t0) }
  list(theta = t0, se = sqrt(1 / i), path = path, del = del)
}
ll <- function(th, y, mu, w) sum(w * (lgamma(th + y) - lgamma(th) - lgamma(y + 1) + th * log(th) + y * log(mu + (y == 0)) - (th + y) * log(th + mu)))
d <- quine; y <- d$Days; one <- rep(1, length(y))
cat("== 1. theta.ml against the account ==\n")
gp <- glm(Days ~ Sex + Age, family = poisson, data = d); mu <- fitted(gp)
r <- theta.ml(y, mu, length(y)); e <- newton(y, mu)
p("theta.ml", c(r, attr(r, "SE"))); p("account ", c(e$theta, e$se)); p("identical", c(identical(as.numeric(r), e$theta), identical(attr(r, "SE"), e$se))); p("path", e$path)
r3 <- tryw("limit 3", theta.ml(y, mu, length(y), limit = 3)); e3 <- newton(y, mu, limit = 3); p("limit 3", c(r3, e3$theta))
rn <- theta.ml(y, mu, 50); en <- newton(y, mu, n = 50); p("n = 50", c(rn, en$theta))
w <- rep(c(1, 2, 0.5, 3), length.out = length(y)); rw <- theta.ml(y, mu, sum(w), weights = w); ew <- newton(y, mu, w); p("weights", c(rw, ew$theta, attr(rw, "SE"), ew$se))
cat("== 2. many zeros: the path ==\n")
yz <- c(0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 12, 0, 0, 1, 0, 0, 30, 0, 0, 2); xz <- 1:20
muz <- fitted(glm(yz ~ xz, family = poisson)); ez <- tryw("account zeros", newton(yz, muz)); p("path zeros", ez$path)
ep <- tryw("account zeros, positive", newton(yz, muz, positive = TRUE)); p("path zeros, positive", ep$path)
p("theta.ml zeros", tryw("theta.ml zeros", theta.ml(yz, muz, 20)))
p("score/info at start", c(sc(ez$path[1], yz, muz, 1), inf(ez$path[1], yz, muz, 1)))
cat("== 3. glm.nb's alternation against the account ==\n")
alt <- function(f, data, y, w = rep(1, length(y)), epsilon = 1e-8, maxit = 25) {
  ctl <- glm.control(epsilon = epsilon, maxit = maxit)
  fit <- glm(f, family = poisson, data = data, control = ctl); mu <- fitted(fit)
  th <- as.numeric(theta.ml(y, mu, sum(w), w, limit = maxit)); Lm <- ll(th, y, mu, w); Lm0 <- Lm + 2 * sqrt(2 * max(1, fit$df.residual)); del <- 1; it <- 0
  d1 <- sqrt(2 * max(1, fit$df.residual))
  while ((it <- it + 1) < maxit && abs(Lm0 - Lm) / d1 + abs(del) > epsilon) {
    t0 <- th
    assign("eta_start", fit$linear.predictors, envir = globalenv()); assign("th_now", th, envir = globalenv())
    fit <- glm(f, family = negative.binomial(th_now), data = data, control = ctl, etastart = eta_start); mu <- fitted(fit)
    th <- as.numeric(theta.ml(y, mu, sum(w), w, limit = maxit)); del <- t0 - th; Lm0 <- Lm; Lm <- ll(th, y, mu, w)
  }
  list(theta = th, coef = coef(fit), twologlik = 2 * Lm, it = it, mu = mu)
}
m <- glm.nb(Days ~ Sex + Age, data = d); a <- alt(Days ~ Sex + Age, d, y)
p("glm.nb ", c(m$theta, m$twologlik, coef(m))); p("account", c(a$theta, a$twologlik, a$coef)); p("alternations", a$it)
p("twologlik formula at glm.nb's fit", c(2 * ll(m$theta, y, fitted(m), one), m$twologlik))
cat("== 4. counts times 1e6 ==\n")
d$big <- d$Days * 1e6; yb <- d$big
mb <- glm.nb(big ~ Sex + Age, data = d, control = glm.control(epsilon = 1e-14, maxit = 500)); mub <- fitted(mb)
p("glm.nb theta", mb$theta); p("mine", 0.43912896824204883)
p("Newton step left at glm.nb's theta", sc(mb$theta, yb, mub, one) / inf(mb$theta, yb, mub, one))
p("theta + step", mb$theta + sc(mb$theta, yb, mub, one) / inf(mb$theta, yb, mub, one))
tt <- tryw("tight", theta.ml(yb, mub, length(yb), eps = 1e-14, limit = 500)); p("theta.ml(eps = 1e-14) at glm.nb's means", tt)
td <- theta.ml(yb, mub, length(yb)); p("theta.ml(default) at glm.nb's means", td)
p("twologlik formula", c(2 * ll(mb$theta, yb, mub, one), mb$twologlik)); p("2 sum log dnbinom", 2 * sum(dnbinom(yb, size = mb$theta, mu = mub, log = TRUE)))
p("2 sum log dnbinom at mine", 2 * sum(dnbinom(yb, size = 0.43912896824204883, mu = mub, log = TRUE)))
