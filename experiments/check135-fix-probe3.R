# 1.35.0 fix of BUG-models-4 and BUG-models-5 (experiments/check135-fix-log.md), probe 3: after the fix, the glm confint
# cases where rStats.js's limits and R's still differ or where rStats.js threw before (likelihood ratio, not Rao). As
# experiments/check135-models-probe1.R: for each limit (rStats.js's after the fix, written in below; R's, from confint)
# the signed root of the likelihood ratio statistic z(b) = sign(b - bhat) sqrt((D(b) - D) / phi) in R, D(b) the
# deviance of the fit with the coefficient fixed at b (its column moved into the offset, glm.fit iterated to epsilon
# 1e-14, maxit 500; from the family's start, else from the full fit's coefficients, NaN where both fail), D that of the
# full fit iterated
# alike, phi summary()'s dispersion. A limit is right when |z(b)| is qnorm((1 + level) / 2). Public calls only.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", v))))
ctl <- glm.control(epsilon = 1e-14, maxit = 500)
zat <- function(f, j, b) {
  if (is.na(b)) return(NA)
  X <- model.matrix(f); off <- if (is.null(f$offset)) rep(0, nrow(X)) else f$offset
  s0 <- coef(f); s0[is.na(s0)] <- 0
  full <- tryCatch(suppressWarnings(glm.fit(X, f$y, weights = f$prior.weights, offset = off, family = f$family, control = ctl, start = s0)),
    error = function(e) suppressWarnings(glm.fit(X, f$y, weights = f$prior.weights, offset = off, family = f$family, control = ctl)))
  st <- full$coefficients[-j]; st[is.na(st)] <- 0
  fitr <- function(...) tryCatch(suppressWarnings(glm.fit(X[, -j, drop = FALSE], f$y, weights = f$prior.weights,
    offset = off + b * X[, j], family = f$family, control = ctl, ...)), error = function(e) NULL)
  r <- fitr()
  if (is.null(r)) r <- fitr(start = st)
  if (is.null(r)) return(NaN)
  phi <- summary(f)$dispersion
  sign(b - full$coefficients[j]) * sqrt(max(r$deviance - full$deviance, 0) / phi)
}
res <- list()

# case 1801: {"family":"binomial","link":"cloglog","maxit":50,"level":0.95}
d <- data.frame(y = c(0, 0, 1, 0, 1, 1, 1, 1, 1, 1), x1 = c(-5.73e-9, -5.560000000000001e-9, -1.154e-8, -4.11e-9, 1.125e-8, 1.662e-8, -3.02e-9, -4.6e-10, 1.037e-8, 5.1900000000000005e-9), x3 = c(-0.0010000057300000001, 0.0009999944400000001, -1.154e-8, -4.11e-9, 0.00100001125, 0.00100001662, -0.00100000302, 0.0009999995400000001, 1.037e-8, 0.00100000519), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = binomial(link = "cloglog"), data = d, control = glm.control(maxit = 50)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(-0.8850545680583044, -15780463.302454364, -1472.3436684733174), upper = c(2.4866181314012143, 601372997.2074233, 1465.0235212238363))
res[["1801"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1852: {"family":"inverse.gaussian","epsilon":1e-8,"maxit":50,"level":0.9,"test":"LRT"}
d <- data.frame(y = c(2.686, 2.823, 1.723, 1.066, 2.831, 1.271, 1.339, 4.388, 2.444, 2.679, 3.868, 1.466, 4.069, 1.582, 1.122, 1.633, 2.569, 1.21, 1.417, 2.385, 1.739, 3.987, 1.667, 1.176, 2.16, 0.451, 2.1, 1.067, 1.499, 1.695), x1 = c(14.006, 0.731, 0.641, 1.693, 15.431, 2.772, 1.525, 21.341, 0.948, 0.482, 3.441, 0.749, 18.377, 1.507, 1.213, 6.276, 20.441, 0.635, 3.468, 0.579, 4.229, 8.011, 0.48, 3.227, 13.707, 2.397, 1.111, 1.479, 1.059, 3.765), x3 = c(14.005, 0.731, 0.641, 1.693, 15.431, 2.772, 1.524, 21.342000000000002, 0.949, 0.483, 3.441, 0.749, 18.375999999999998, 1.507, 1.2120000000000002, 6.277, 20.442, 0.635, 3.469, 0.579, 4.229, 8.01, 0.481, 3.226, 13.707, 2.3979999999999997, 1.111, 1.48, 1.059, 3.766), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = inverse.gaussian(), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.9))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(0.2530831401734782, NA, -36.15892333912923), upper = c(0.44759477219192734, 36.14656083490187, 95.91544768424453))
res[["1852"]] <- list(converged = f$converged, level = 0.9, target = qnorm((1 + 0.9) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1866: {"family":"poisson","epsilon":1e-8,"level":0.99,"test":"LRT"}
d <- data.frame(y = c(7, 4, 1, 5, 1, 5, 0, 0, 0, 0, 4, 0, 2, 7, 4), x1 = c(10.674, 9.708, 13.24, 8.911, 9.848, 10.807, 7.42, 6.281, 4.056, 8.193, 11.041, 7.8, 9.2, 11.908, 8.559), x3 = c(10.674, 9.707, 13.239, 8.911, 9.849, 10.807, 7.421, 6.282, 4.055, 8.193, 11.041, 7.7989999999999995, 9.200999999999999, 11.908999999999999, 8.558), o = c(-0.47, -0.054, 0.462, -0.135, -0.149, 0.296, 0.261, -0.096, 0.313, -0.364, 0.062, -0.2, 0.247, 0.404, -0.164), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = poisson(), data = d, offset = o, control = glm.control(epsilon = 1e-8)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.99))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(-3.368702436962831, -560.6703240719877, -446.5988867003868), upper = c(0.7802140715489976, 446.77138300949184, 560.9160280558885))
res[["1866"]] <- list(converged = f$converged, level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1875: {"family":"inverse.gaussian","link":"log","epsilon":1e-8,"level":0.95,"test":"LRT"}
d <- data.frame(y = c(482200000, 272500000, 372800000, 153800000, 28199999.999999996, 34200000, 59400000, 56399999.99999999, 145000000, 731100000, 119400000, 34900000, 147300000, 326500000, 42600000, 93100000, 941499999.9999999, 157000000, 201900000, 268700000, 105000000, 174200000, 118800000, 278700000, 121000000, 146200000, 302600000, 35400000, 169100000, 253100000, 83300000, 306100000, 26900000, 131000000, 244899999.99999997, 354400000, 23900000, 140800000, 94100000, 167900000), g = c("b", "b", "b", "a", "a", "b", "a", "a", "a", "b", "a", "a", "b", "a", "a", "b", "b", "b", "a", "a", "b", "a", "b", "a", "a", "a", "b", "a", "a", "a", "a", "a", "a", "b", "a", "a", "b", "a", "a", "b"), h = c("p", "p", "q", "q", "p", "q", "p", "p", "p", "q", "p", "p", "p", "q", "q", "q", "q", "q", "q", "p", "q", "p", "q", "q", "q", "p", "q", "q", "q", "q", "p", "q", "p", "q", "q", "q", "q", "p", "p", "q"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ g * h, family = inverse.gaussian(link = "log"), data = d, control = glm.control(epsilon = 1e-8)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(18.204730963649396, 0.19899269560469202, 0.13650587883192142, -35.444122877714456), upper = c(18.85695987321453, NA, 1.337208907778728, 0.3737814899108733))
res[["1875"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1882: {"family":"binomial","link":"probit","maxit":50}
d <- data.frame(y = c(1, 1, 0, 0, 1, 1, 1, 1, 1, 0), x2 = c(1.843, -0.904, -1.231, 0.937, 1.057, 1.543, 0.485, 0.596, 0.025, 0.79), z = c(1.2919999999999998, 2.548, 4.680000000000001, 0.738, 0.271, 0.337, 3.73, 3.8859999999999997, 2.029, 0.851), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ log(z) + x2, family = binomial(link = "probit"), data = d, control = glm.control(maxit = 50)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(-1.0789519822144247, -0.8262858564435756, -0.5766079203323788), upper = c(1.3373548223148184, 2.091573734301091, 2.3798339804364677))
res[["1882"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1862: {"family":"binomial","link":"cauchit","maxit":50,"level":0.99}
d <- data.frame(s = c(0, 0, 0, 0, 0, 5, 3, 0, 4, 0, 4, 6, 1, 4, 5, 1, 7, 0, 4, 2, 3, 0, 1, 0, 3, 3, 0, 4, 4, 3, 1, 0, 7, 6, 6, 0, 3, 7, 5, 0), f = c(5, 7, 2, 6, 4, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 5, 0, 2, 0, 0, 4, 0, 0, 0, 0, 2, 0, 0, 0, 8, 0, 0, 0, 1), x1 = c(-3.94e-9, -5.41e-9, -1.706e-8, -6.17e-9, -1.226e-8, -1.2869999999999999e-8, 3.52e-9, -6.2e-10, 1.065e-8, -1.089e-8, 8.97e-9, -8.61e-9, -1.2980000000000001e-8, 3.3800000000000003e-9, 1.3069999999999999e-8, 5.490000000000001e-9, 2.42e-9, -3.81e-9, 1.0009999999999998e-8, 7.83e-9, -5.8799999999999995e-9, -9.89e-9, -3.24e-9, -1.225e-8, 1.23e-9, 3.3e-9, -6.54e-9, 4.98e-9, 3.48e-9, 2.035e-8, 5.590000000000001e-9, 2.59e-9, 2.032e-8, 1.468e-8, -1.44e-9, -1.763e-8, -1.362e-8, 5.9e-10, -6.4e-9, -8.329999999999999e-9), x3 = c(-3.94e-9, -5.41e-9, 0.00099998294, 0.00099999383, 0.00099998774, -1.2869999999999999e-8, 3.52e-9, -6.2e-10, 0.00100001065, 0.00099998911, -0.00099999103, -0.00100000861, 0.00099998702, 3.3800000000000003e-9, -0.00099998693, 5.490000000000001e-9, 2.42e-9, 0.00099999619, 0.00100001001, -0.00099999217, -0.00100000588, -0.00100000989, 0.00099999676, -0.00100001225, 0.00100000123, 3.3e-9, -6.54e-9, 0.00100000498, -0.00099999652, 0.00100002035, 0.00100000559, 2.59e-9, 2.032e-8, -0.00099998532, -1.44e-9, 0.00099998237, -0.00100001362, 5.9e-10, -6.4e-9, 0.00099999167), w = c(1.756, 1.504, 1.348, 2.915, 0.588, 1.783, 1.568, 1.361, 2.394, 0.764, 2.162, 2.229, 0.324, 1.537, 0.968, 1.314, 2.253, 1.146, 2.265, 2.505, 1.831, 2.59, 2.476, 0.373, 2.828, 2.533, 1.126, 0.747, 0.483, 0.688, 0.937, 0.223, 2.876, 2.757, 2.998, 0.863, 0.619, 1.058, 1.053, 2.067), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x1 + x3, family = binomial(link = "cauchit"), data = d, weights = w, control = glm.control(maxit = 50)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.99))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(1.500149631709336, 317436543.16662437, -6624.180418714892), upper = c(5.820562254083182, 1355804471.3746157, -1198.044459423553))
res[["1862"]] <- list(converged = f$converged, level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1886: {"family":"quasibinomial","link":"cloglog","epsilon":1e-10,"test":"LRT"}
d <- data.frame(y = c(1, 1, 0, 1, 1, 0, 0, 1, 0, 1), x2 = c(1.349, 0.336, 0.833, 1.164, -0.024, 0.822, -1.043, -0.315, 0.397, 0.218), z = c(1.0599999999999998, 0.66, 0.9, 1.821, 1.275, 0.479, 0.769, 1.2189999999999999, 4.894, 0.298), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ log(z) + x2, family = quasibinomial(link = "cloglog"), data = d, control = glm.control(epsilon = 1e-10)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(-1.771449602146892, -1.8984532411744142, -1.0280947764415385), upper = c(0.7905903985327837, 0.9496478450465948, 2.1480998999518053))
res[["1886"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1907: {"family":"quasibinomial","link":"cloglog"}
d <- data.frame(s = c(1, 2, 1, 0, 5, 0), nt = c(8, 3, 1, 2, 6, 1), x1 = c(5, 5, 4, 3, 4, 5), x2 = c(-1.004, -0.808, -0.741, 0.152, -0.754, -2.365), stringsAsFactors = FALSE)
d$y <- d$s / d$nt; d$w <- d$nt
f <- suppressWarnings(glm(y ~ x1 + x2, family = quasibinomial(link = "cloglog"), data = d, weights = w, control = glm.control()))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(-9.840998777635292, NA, -3.0414147474229303), upper = c(11.299870751284974, 2.6998568624050363, 5.138134972370533))
res[["1907"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1911: {"family":"poisson","link":"sqrt","epsilon":0.000001,"maxit":50}
d <- data.frame(y = c(2, 4, 0, 1, 0, 1), x1 = c(-54400000.00000001, -8600000, -110100000, 166400000, -25700000, 128400000), x3 = c(-54400000.00100001, -8599999.999, -110100000.001, 166399999.999, -25700000.001, 128399999.999), w = c(2.421, 2.426, 0.3, 0.507, 0.535, 1.135), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = poisson(link = "sqrt"), data = d, weights = w, control = glm.control(epsilon = 0.000001, maxit = 50)))
ci <- tryCatch(matrix(suppressWarnings(suppressMessages(confint(f, level = 0.95))), ncol = 2), error = function(e) matrix(NA_real_, length(coef(f)), 2))
js <- list(lower = c(1.1409592785788583, NA, NA), upper = c(1.8639776448380778, 3.5666516443259517e-9, NA))
res[["1911"]] <- list(converged = f$converged, level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
