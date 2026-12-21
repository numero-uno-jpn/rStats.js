# oracle-platform: arm64 (the references are computed by Rmpfr, which the emulated x86_64 R runs 15 times slower; the fits of MASS are compared loosely)
# issue: 595
# The edge cases of 1.42.0 (negative binomial regression) for test/fixtures/glmnb142edge.json:
#   theta  : the roots of the score of theta for designed (y, mu, w), all of them, in 300 bits (Rmpfr), the gain of the
#            log-likelihood over the Poisson limit at each, and the roots of theta.md's and theta.mm's equations;
#            MASS's theta.ml / theta.md / theta.mm on the same data
#   family : the unit deviance and the log density of negative.binomial(theta) over extreme (y, mu, theta), in 2400 bits
#   fits   : MASS's glm.nb and glm on degenerate and extreme data (what R returns, errors and warnings included)
# Public calls only; the formulas are those of oracle/glmnb-behaviour.md. Log: experiments/glmnb142-log.md, section 4.
library(jsonlite)
suppressPackageStartupMessages({ library(MASS); library(Rmpfr) })
run <- function(expr) {
  warns <- character(0)
  value <- withCallingHandlers(
    tryCatch(expr, error = function(e) structure(list(message = conditionMessage(e)), class = "caught")),
    warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) invokeRestart("muffleMessage"))
  if (inherits(value, "caught")) return(list(error = value$message, warnings = unique(warns)))
  list(value = value, warnings = unique(warns))
}
out <- list(R = R.version.string, arch = R.version$arch, MASS = as.character(packageVersion("MASS")))
P <- 300
M <- function(v, bits = P) mpfr(v, bits)
num <- function(v) asNumeric(v)

# ---- theta: the score, its roots and the likelihood ----
score <- function(t, y, mu, w) { y <- M(y); mu <- M(mu); sum(M(w) * (digamma(y + t) - digamma(t) + log(t) + 1 - log(t + mu) - (y + t) / (mu + t))) }
# log NB(y; theta, mu) - log Poisson(y; mu), summed: lgamma(y + t) - lgamma(t) - y log t - (t + y) log1p(mu / t) + mu
gain <- function(t, y, mu, w, bits = 1200) { t <- M(t, bits); y <- M(y, bits); mu <- M(mu, bits); sum(M(w, bits) * (lgamma(y + t) - lgamma(t) - y * log(t) - (t + y) * log1p(mu / t) + mu)) }
ylogy <- function(y, mu) { r <- 0 * mu; k <- which(asNumeric(y) > 0); if (length(k)) r[k] <- y[k] * log(y[k] / mu[k]); r }
# (in 1400 bits: y + t must hold both a count of 1e300 and a theta of 1e-12)
deviance_nb <- function(t, y, mu, w) { t <- M(t, 1400); y <- M(y, 1400); mu <- M(mu, 1400); sum(M(w, 1400) * 2 * (ylogy(y, mu) - (y + t) * log((y + t) / (mu + t)))) }
pearson_nb <- function(t, y, mu, w) { y <- M(y); mu <- M(mu); sum(M(w) * (y - mu)^2 / (mu + mu^2 / t)) }
refine <- function(f, lo, hi) { r <- unirootR(f, lower = M(lo), upper = M(hi), tol = 1e-60); r$root }
# every sign change of f on a grid of 20 points per decade
roots_of <- function(f, from = -12, to = 30) {
  g <- 10^seq(from, to, by = 0.05)
  v <- sapply(g, function(t) num(sign(f(M(t)))))
  k <- which(v[-1] != v[-length(v)] & v[-1] != 0)
  lapply(k, function(i) refine(f, g[i], g[i + 1]))
}
theta_case <- function(y, mu, w = rep(1, length(y)), dfr = NULL, from = -12, to = 30, mass = TRUE) {
  mu <- rep_len(mu, length(y))
  f <- function(t) score(t, y, mu, w)
  rs <- roots_of(f, from, to)
  info <- function(t) { h <- M(1e-40); -(f(t * (1 + h)) - f(t * (1 - h))) / (2 * t * h) }
  S <- sum(M(w) * ((M(y) - M(mu))^2 - M(y)))
  # S by its sign (it overflows as a double), the gain and the information for the weights over their largest
  wn <- num(M(w) / max(w))
  o <- list(y = y, mu = mu, w = w, S_sign = num(sign(S)), w_max = max(w),
            roots = sapply(rs, num), gain = sapply(rs, function(t) num(gain(t, y, mu, wn))), info = sapply(rs, function(t) num(info(t) / max(w))))
  if (!is.null(dfr)) {
    o$dfr <- dfr
    o$md <- sapply(roots_of(function(t) deviance_nb(t, y, mu, w) - dfr, from, to), num)
    o$mm <- sapply(roots_of(function(t) pearson_nb(t, y, mu, w) - dfr, from, to), num)
    o$poisson_deviance <- num(sum(M(w) * 2 * (ylogy(M(y), M(mu)) - (M(y) - M(mu)))))
    o$poisson_pearson <- num(sum(M(w) * (M(y) - M(mu))^2 / M(mu)))
  }
  if (mass) {
    r <- run(theta.ml(y, mu, sum(w), weights = w, limit = 100))
    o$mass_ml <- if (is.null(r$error)) list(theta = as.numeric(r$value), se = attr(r$value, "SE"), warnings = r$warnings) else r
    if (!is.null(dfr)) {
      r <- run(theta.md(y, mu, dfr, weights = w, limit = 100)); o$mass_md <- if (is.null(r$error)) list(theta = as.numeric(r$value), warnings = r$warnings) else r
      r <- run(theta.mm(y, mu, dfr, weights = w, limit = 100)); o$mass_mm <- if (is.null(r$error)) list(theta = as.numeric(r$value), warnings = r$warnings) else r
    }
  }
  o
}
th <- list()
# zeros beside large means (the score's log((y + t)/(mu + t)) near log 0), and large counts
for (e in c(8, 12, 16, 30)) th[[paste0("zeros", e)]] <- theta_case(c(0, 0, 3, 1, 50) * 10^e, 10^e, dfr = 3, from = -12, to = e + 6)
for (e in c(10, 100, 150, 200, 300)) th[[paste0("huge", e)]] <- theta_case(c(1, 3, 0.1, 5) * 10^e, 10^e, dfr = 3, from = -6, to = min(e + 6, 307), mass = e < 300)
th$small_y_large_mu <- theta_case(c(1, 2, 0, 7, 3e13, 1e12), c(1e13, 1e13, 1e13, 1e13, 1e13, 1e13), dfr = 4, to = 20)
th$one_large <- theta_case(c(rep(0, 9), 1e6), 1e5, dfr = 9, to = 12)
th$weights_1e300 <- theta_case(c(1, 3, 0.1, 5) * 1e10, 1e10, w = rep(1e300, 4), dfr = 3e300, from = -6, to = 16, mass = FALSE)
th$weights_1em300 <- theta_case(c(1, 3, 0.1, 5) * 1e10, 1e10, w = rep(1e-300, 4), dfr = 3e-300, from = -6, to = 16, mass = FALSE)
# a root at a chosen theta: an overdispersed part A and an underdispersed part B with the weight lambda that puts the
# root of score_A + lambda score_B at the target (the series of the score start at theta = 20, and at theta + y = 20)
yA <- c(0, 9, 2, 31, 5, 0, 14, 1, 22, 3); muA <- c(4, 6, 5, 9, 7, 3, 8, 4, 10, 6)
yB <- c(5, 6, 5, 7, 6, 5, 6, 7, 6, 5, 18, 19, 21, 20); muB <- c(rep(6, 10), rep(19.5, 4))
for (target in c(5, 19.5, 19.999999, 20, 20.000001, 20.5, 100, 1e4, 1e8, 1e12, 1e15)) {
  lambda <- num(-score(M(target), yA, muA, rep(1, 10)) / score(M(target), yB, muB, rep(1, 14)))
  th[[paste0("target", format(target, digits = 9))]] <- c(theta_case(c(yA, yB), c(muA, muB), w = c(rep(1, 10), rep(lambda, 14)), dfr = 20, from = -6, to = 20, mass = target <= 100), list(target = target))
}
# more than one root (found by a random search, experiments/glmnb142-edge4.ts)
th$three_roots <- theta_case(c(3, 1, 41, 0), c(0.20965767937212285, 0.08059632893766147, 31.536721586827948, 0.1655520964934997), dfr = 3)
th$dip_inner_above <- theta_case(c(0, 30, 2), c(4.727, 31.18, 0.1337), dfr = 2)
th$dip_limit_above <- theta_case(c(2, 0, 12, 4, 3, 0, 0), c(0.4555, 0.03628, 11.71, 6.423, 0.05884, 0.1545, 0.4827), dfr = 6)
th$dip_far <- theta_case(c(1, 3, 5, 1, 1, 12, 30, 3, 1, 1, 1), c(0.986, 0.9246, 6.564, 0.2301, 0.07706, 7.782, 28.2, 7.978, 0.2404, 1.41, 2.851), dfr = 10)
th$S_zero <- theta_case(c(0, 2, 2, 0), 1, dfr = 3)
th$underdispersed <- theta_case(c(2, 3, 2, 3, 2, 3), 2.5, dfr = 5)
th$noninteger <- theta_case(c(0.5, 3.2, 0, 12.7, 4.1, 9.9, 0.3, 22.5), c(2, 3, 4, 6, 5, 8, 3, 9), dfr = 6)
out$theta <- th

# ---- family: the unit deviance and the log density ----
B <- 2400
ys <- c(0, 1, 2, 17, 1e3, 1e8, 1e15, 1e100, 0.5, 2.5, 1e-5, 1234.5)
mus <- c(1e-300, 1e-10, 0.3, 1, 7, 1e4, 1e10, 1e15, 1e100, 1e300)
ths <- c(1e-300, 1e-10, 1e-3, 0.5, 1, 19.5, 20.5, 1e3, 1e8, 1e15, 1e100, 1e300)
g <- expand.grid(y = ys, mu = mus, theta = ths)
dev1 <- function(y, mu, t) { y <- M(y, B); mu <- M(mu, B); t <- M(t, B); num(2 * ((if (y > 0) y * log(y / mu) else 0 * mu) - (y + t) * log((y + t) / (mu + t)))) }
ld1 <- function(y, mu, t) { y <- M(y, B); mu <- M(mu, B); t <- M(t, B); num(lgamma(y + t) - lgamma(t) - lgamma(y + 1) + t * log(t / (t + mu)) + y * log(mu / (t + mu))) }
out$family <- list(y = g$y, mu = g$mu, theta = g$theta, dev = mapply(dev1, g$y, g$mu, g$theta), logdens = mapply(ld1, g$y, g$mu, g$theta),
                   # the Poisson limit (theta = Inf)
                   poisson = list(y = rep(ys, each = length(mus)), mu = rep(mus, length(ys)),
                                  logdens = mapply(function(y, mu) { y <- M(y, B); mu <- M(mu, B); num(y * log(mu) - mu - lgamma(y + 1)) }, rep(ys, each = length(mus)), rep(mus, length(ys)))))

# near the mean (the forms of the deviance for far responses lose digits there)
gn <- expand.grid(delta = c(-0.3, -0.09, -1e-2, -1e-4, -1e-8, 0, 1e-8, 1e-4, 1e-2, 0.09, 0.3), mu = c(7, 1e4, 1e10), theta = c(1e-3, 0.5, 20.5, 1e3, 1e8))
gn$y <- gn$mu * (1 + gn$delta)
out$family_near <- list(y = gn$y, mu = gn$mu, theta = gn$theta, dev = mapply(dev1, gn$y, gn$mu, gn$theta))

# ---- fits ----
nb <- function(expr) {
  r <- run(expr)
  if (!is.null(r$error)) return(r)
  f <- r$value
  list(coefficients = unname(coef(f)), theta = f$theta, se_theta = f$SE.theta, twologlik = f$twologlik, deviance = deviance(f), aic = f$aic,
       df_residual = f$df.residual, rank = f$rank, converged = f$converged, th_warn = f$th.warn, warnings = r$warnings)
}
gl <- function(expr) {
  r <- run(expr)
  if (!is.null(r$error)) return(r)
  f <- r$value
  list(coefficients = unname(coef(f)), deviance = deviance(f), null_deviance = f$null.deviance, aic = f$aic, iter = f$iter, converged = f$converged,
       rank = f$rank, dispersion = summary(f)$dispersion, warnings = r$warnings)
}
tight <- glm.control(epsilon = 1e-14, maxit = 500)
d <- quine
d$w <- rep(c(1, 2, 0.5, 3, 0), length.out = nrow(d))
d$z <- (seq_len(nrow(d)) %% 7) / 3
d$one <- 1
trend <- function(y) data.frame(y = y, x = seq_along(y) - 1 - length(y) %/% 2)
fits <- list(
  # the likelihood of theta with an inner maximum beside the Poisson limit, at the means of the Poisson fit
  trend10 = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 1, 2, 1, 6, 4, 47, 128)))), trend10_tight = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 1, 2, 1, 6, 4, 47, 128)), control = tight)),
  trend10_init = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 1, 2, 1, 6, 4, 47, 128)), init.theta = 6, control = tight)),
  trend10_poisson = gl(glm(y ~ x, family = poisson, data = trend(c(0, 0, 0, 1, 2, 1, 6, 4, 47, 128)), control = tight)),
  trend6 = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 2, 0, 16)))), trend6_init = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 2, 0, 16)), init.theta = 1.28, control = tight)),
  trend6_poisson = gl(glm(y ~ x, family = poisson, data = trend(c(0, 0, 0, 2, 0, 16)), control = tight)),
  trend12 = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217)))), trend12_tight = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217)), control = tight)),
  trend12_init_small = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217)), init.theta = 1, control = tight)),
  trend12_init_large = nb(glm.nb(y ~ x, data = trend(c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217)), init.theta = 300, control = tight)),
  trend12_poisson = gl(glm(y ~ x, family = poisson, data = trend(c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217)), control = tight)),
  # degenerate data
  zero_level = nb(glm.nb(y ~ f, data = data.frame(y = c(0, 0, 0, 0, 3, 9, 1, 30, 2, 14, 0, 55), f = rep(c("a", "b", "c"), each = 4)))),
  n2 = nb(glm.nb(y ~ 1, data = data.frame(y = c(4, 40)))), n2_tight = nb(glm.nb(y ~ 1, data = data.frame(y = c(4, 40)), control = tight)),
  one_nonzero = nb(glm.nb(y ~ 1, data = data.frame(y = c(0, 0, 0, 0, 0, 0, 0, 3)))), one_nonzero_tight = nb(glm.nb(y ~ 1, data = data.frame(y = c(0, 0, 0, 0, 0, 0, 0, 3)), control = tight)),
  one_large = nb(glm.nb(y ~ 1, data = data.frame(y = c(rep(0, 9), 1e6)))), one_large_tight = nb(glm.nb(y ~ 1, data = data.frame(y = c(rep(0, 9), 1e6)), control = tight)),
  saturated = nb(glm.nb(y ~ f, data = data.frame(y = c(3, 0, 7, 12, 1), f = letters[1:5]))),
  constant = nb(glm.nb(y ~ x, data = data.frame(y = rep(5, 6), x = 1:6))),
  # links
  identity = nb(glm.nb(Days ~ Age + z, data = d, link = identity)), sqrt = nb(glm.nb(Days ~ Age + z, data = d, link = sqrt)), sqrt_tight = nb(glm.nb(Days ~ Age + z, data = d, link = sqrt, control = tight)),
  identity_age = nb(glm.nb(Days ~ Age, data = d, link = identity, control = tight)),
  inverse = nb(glm.nb(Days ~ Age, data = d, link = "inverse")),
  identity_steep = nb(glm.nb(y ~ x, data = data.frame(y = c(0, 0, 0, 1, 0, 2, 9, 14, 30, 55), x = 1:10), link = identity)),
  sqrt_steep = nb(glm.nb(y ~ x, data = data.frame(y = c(0, 0, 0, 1, 0, 2, 9, 14, 30, 55), x = 1:10), link = sqrt)),
  # weights and covariates
  w = nb(glm.nb(Days ~ Sex + Age + z, data = d, weights = w, control = tight)),
  w_1em100 = nb(glm.nb(Days ~ Sex + Age + z, data = transform(d, w = w * 1e-100), weights = w, control = tight)),
  w_1e100 = nb(glm.nb(Days ~ Sex + Age + z, data = transform(d, w = w * 1e100), weights = w, control = tight)),
  z_plus_1e8 = nb(glm.nb(Days ~ Sex + Age + z, data = transform(d, z = z + 1e8))), z_plus_1e12 = nb(glm.nb(Days ~ Sex + Age + z, data = transform(d, z = z + 1e12))),
  base = nb(glm.nb(Days ~ Sex + Age + z, data = d, control = tight)),
  # the family at the ends of theta
  glm_theta_1em8 = gl(glm(Days ~ Sex + Age + z, family = negative.binomial(1e-8), data = d)), glm_theta_1em12 = gl(glm(Days ~ Sex + Age + z, family = negative.binomial(1e-12), data = d)),
  glm_theta_1e8 = gl(glm(Days ~ Sex + Age + z, family = negative.binomial(1e8), data = d)), glm_theta_1e100 = gl(glm(Days ~ Sex + Age + z, family = negative.binomial(1e100), data = d)),
  # large counts
  glm_y_1e150 = gl(glm(I((Days + 1) * 1e150) ~ Age, family = negative.binomial(2), data = d)), glm_y_1e200 = gl(glm(I((Days + 1) * 1e200) ~ Age, family = negative.binomial(2), data = d)),
  nb_y_1e150 = nb(glm.nb(I((Days + 1) * 1e150) ~ Age, data = d)), nb_y_1e15 = nb(glm.nb(I(Days * 1e15) ~ Age, data = d)),
  # a response that is not an integer: the family's aic and glm.nb's twologlik
  noninteger = nb(glm.nb(I(y + 0.5) ~ x, data = data.frame(y = c(1, 5, 20, 0, 3, 44, 2, 9), x = c(1, 2, 3, 1.5, 2.5, 4, 0.5, 3.5)), control = tight)),
  noninteger_init = nb(glm.nb(I(y + 0.5) ~ x, data = data.frame(y = c(1, 5, 20, 0, 3, 44, 2, 9), x = c(1, 2, 3, 1.5, 2.5, 4, 0.5, 3.5)), init.theta = 5, control = tight)),
  noninteger_glm = gl(glm(I(y + 0.5) ~ x, family = negative.binomial(2), data = data.frame(y = c(1, 5, 20, 0, 3, 44, 2, 9), x = c(1, 2, 3, 1.5, 2.5, 4, 0.5, 3.5)), control = tight)))
out$fits <- fits
out$data <- list(Days = d$Days, Sex = as.character(d$Sex), Age = as.character(d$Age), w = d$w, z = d$z)

writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = FALSE), file.path("/out", "glmnb142edge.json"))
