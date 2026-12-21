# 1.35.0 fuzz135-models, probe 1 (experiments/check135-models-log.md): the glm confint cases where rStats.js's limits
# and R's differ by more than 1e-3 standard errors, or one of them is NA/NaN. For each limit (rStats.js's, from the
# fuzz case's fit, written in below; R's, from confint), the signed root of the likelihood ratio statistic
# z(b) = sign(b - bhat) sqrt((D(b) - D) / phi) in R: D(b) the deviance of the fit with the coefficient fixed at b (its
# column moved into the offset, glm.fit iterated to epsilon 1e-14), D that of the full fit iterated alike, phi
# summary()'s dispersion. A limit is right when |z(b)| is qnorm((1 + level) / 2). Public calls only.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", sprintf("%.17g", v))))
ctl <- glm.control(epsilon = 1e-14, maxit = 500)
zat <- function(f, j, b) {
  if (is.na(b)) return(NA)
  X <- model.matrix(f); off <- if (is.null(f$offset)) rep(0, nrow(X)) else f$offset
  full <- glm.fit(X, f$y, weights = f$prior.weights, offset = off, family = f$family, control = ctl)
  r <- tryCatch(suppressWarnings(glm.fit(X[, -j, drop = FALSE], f$y, weights = f$prior.weights, offset = off + b * X[, j],
    family = f$family, control = ctl)), error = function(e) NULL)
  if (is.null(r)) return(NaN)
  phi <- summary(f)$dispersion
  sign(b - full$coefficients[j]) * sqrt(max(r$deviance - full$deviance, 0) / phi)
}
res <- list()

# case 1838: {"family":"binomial","link":"cloglog","epsilon":1e-8,"level":0.95}
d <- data.frame(s = c(0, 1, 1, 7, 2), f = c(2, 0, 2, 1, 3), x1 = c(-0.022, 5.17, -0.448, 0.038, 1.216), x2 = c(-0.061, -0.747, -0.367, 0.687, -1.989), x4 = c(-0.08299999999999999, 4.423, -0.815, 0.7250000000000001, -0.7730000000000001), w = c(0.645, 2.906, 2.107, 2.56, 2.377), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x1 + x2 + x4, family = binomial(link = "cloglog"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.95)), ncol = 2)
js <- list(lower = c(-0.829502735051839, 0.16323026280023198, 0.4157895660525253, NA), upper = c(0.4009095797817071, 3.3617924476893783, 2.0512582300555855, NA))
res[["1838"]] <- list(level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1854: {"family":"quasipoisson","epsilon":1e-8,"test":"LRT"}
d <- data.frame(y = c(6, 1, 2, 2, 2, 0), x1 = c(9.947, 7.054, 5.751, 11.873, 9.069, -0.026), x2 = c(-0.252, 1.395, 0.055, -1.461, -1.269, 0.713), w = c(1.531, 1.835, 1.282, 2.044, 0.425, 1.22), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ poly(x1, 2) + x2, family = quasipoisson(link = "log"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.95)), ncol = 2)
js <- list(lower = c(-3.710599779486992, -0.37285778136028275, -10.659511052053828, -1.2353765438590707), upper = c(1.1166647281624977, 20.417747696375592, 1.014852789978028, 1.0488661820191891))
res[["1854"]] <- list(level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1862: {"family":"binomial","link":"cauchit","maxit":50,"level":0.99}
d <- data.frame(s = c(0, 0, 0, 0, 0, 5, 3, 0, 4, 0, 4, 6, 1, 4, 5, 1, 7, 0, 4, 2, 3, 0, 1, 0, 3, 3, 0, 4, 4, 3, 1, 0, 7, 6, 6, 0, 3, 7, 5, 0), f = c(5, 7, 2, 6, 4, 0, 0, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 7, 0, 0, 0, 5, 0, 2, 0, 0, 4, 0, 0, 0, 0, 2, 0, 0, 0, 8, 0, 0, 0, 1), x1 = c(-3.94e-9, -5.41e-9, -1.706e-8, -6.17e-9, -1.226e-8, -1.2869999999999999e-8, 3.52e-9, -6.2e-10, 1.065e-8, -1.089e-8, 8.97e-9, -8.61e-9, -1.2980000000000001e-8, 3.3800000000000003e-9, 1.3069999999999999e-8, 5.490000000000001e-9, 2.42e-9, -3.81e-9, 1.0009999999999998e-8, 7.83e-9, -5.8799999999999995e-9, -9.89e-9, -3.24e-9, -1.225e-8, 1.23e-9, 3.3e-9, -6.54e-9, 4.98e-9, 3.48e-9, 2.035e-8, 5.590000000000001e-9, 2.59e-9, 2.032e-8, 1.468e-8, -1.44e-9, -1.763e-8, -1.362e-8, 5.9e-10, -6.4e-9, -8.329999999999999e-9), x3 = c(-3.94e-9, -5.41e-9, 0.00099998294, 0.00099999383, 0.00099998774, -1.2869999999999999e-8, 3.52e-9, -6.2e-10, 0.00100001065, 0.00099998911, -0.00099999103, -0.00100000861, 0.00099998702, 3.3800000000000003e-9, -0.00099998693, 5.490000000000001e-9, 2.42e-9, 0.00099999619, 0.00100001001, -0.00099999217, -0.00100000588, -0.00100000989, 0.00099999676, -0.00100001225, 0.00100000123, 3.3e-9, -6.54e-9, 0.00100000498, -0.00099999652, 0.00100002035, 0.00100000559, 2.59e-9, 2.032e-8, -0.00099998532, -1.44e-9, 0.00099998237, -0.00100001362, 5.9e-10, -6.4e-9, 0.00099999167), w = c(1.756, 1.504, 1.348, 2.915, 0.588, 1.783, 1.568, 1.361, 2.394, 0.764, 2.162, 2.229, 0.324, 1.537, 0.968, 1.314, 2.253, 1.146, 2.265, 2.505, 1.831, 2.59, 2.476, 0.373, 2.828, 2.533, 1.126, 0.747, 0.483, 0.688, 0.937, 0.223, 2.876, 2.757, 2.998, 0.863, 0.619, 1.058, 1.053, 2.067), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x1 + x3, family = binomial(link = "cauchit"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 50)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(1.500149631709336, 317436543.16662437, NA), upper = c(NA, NA, -1198.044459423553))
res[["1862"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1869: {"family":"Gamma","link":"inverse","level":0.99}
d <- data.frame(y = c(185800000, 134100000, 43200000, 201700000, 193200000, 168800000, 335900000, 217200000.00000003, 160200000, 262000000, 155600000, 136700000, 206999999.99999997, 216100000, 158400000, 183100000, 384000000, 139900000, 254000000, 181000000, 143300000, 139600000, 251300000, 138100000, 84700000, 197300000, 163000000, 175500000, 218600000, 154600000), x1 = c(-1.569, -3.787, 3.372, 3.794, 1.785, 1.593, 0.475, 10.853, 2.271, 1.113, -7.216, -0.283, 1.512, 4.433, 0.239, -1.653, 43.479, -2.132, 4.919, 1.639, -4.295, -1.529, 1.811, 0.817, 0.895, -4.929, -4.14, 2.548, 7.184, -2.38), w = c(1, 2, 3, 2, 2, 1, 3, 1, 3, 1, 3, 3, 2, 2, 2, 2, 1, 1, 2, 2, 3, 2, 1, 1, 2, 3, 2, 3, 2, 1), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1, family = Gamma(link = "inverse"), data = d, weights = w, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(4.8467047010952364e-9, -1.2622611643132782e-10), upper = c(6.676805867481965e-9, 1.9000266932559013e-11))
res[["1869"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1870: {"family":"binomial","link":"cauchit","epsilon":0.000001,"level":0.99}
d <- data.frame(y = c(1, 1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1), x1 = c(100000002.605, 100000000.164, 99999998.408, 100000000.635, 100000001.855, 100000001.974, 99999998.907, 100000001.116, 99999998.729, 99999999.921, 99999999.725, 99999999.161, 100000000.876, 100000000.899, 99999998.129), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + I(x1^2), family = binomial(link = "cauchit"), data = d, control = glm.control(epsilon = 0.000001, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(NA, -0.23524992462049601, NA), upper = c(NA, 10.360037966533373, NA))
res[["1870"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1898: {"family":"gaussian","link":"inverse","epsilon":1e-8,"maxit":25,"level":0.99}
d <- data.frame(y = c(313600000, 164600000, 206199999.99999997, 191400000, 152400000, 210300000.00000003), x1 = c(3, 0, 2, 0, 0, 2), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + I(x1^2), family = gaussian(link = "inverse"), data = d, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(5.159453153846934e-9, -1.0941964594340676e-9, -7.94837652725913e-10), upper = c(6.891117570164354e-9, 1.541371348976862e-9, 2.077180383987935e-11))
res[["1898"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1868: {"family":"binomial","link":"cauchit","epsilon":1e-10,"maxit":25,"level":0.99,"test":"LRT"}
d <- data.frame(s = c(0, 4, 0, 4, 4), f = c(1, 4, 1, 1, 4), x1 = c(-4.97, 0.057, -0.834, 0.787, -3.766), x2 = c(-1.884, -1.116, 0.257, -0.901, 0.12), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x1 + x2, family = binomial(link = "cauchit"), data = d, control = glm.control(epsilon = 1e-10, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(-1.9333415743373992, -0.5762256174241366, -2.5901628374126817), upper = c(20.247331459967477, 5.967434500228067, 18.47879984791081))
res[["1868"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1893: {"family":"binomial","link":"logit","maxit":50,"level":0.95,"test":"LRT"}
d <- data.frame(y = c(1, 0, 0, 0, 1, 0, 1, 0), x1 = c(1.1070000000000001e-8, 8.45e-9, -7.2499999999999996e-9, -6.18e-9, 4.71e-9, -8.39e-9, 1.462e-8, -9.19e-9), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + I(x1^2), family = binomial(link = "logit"), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
ci <- matrix(suppressMessages(confint(f, level = 0.95)), ncol = 2)
js <- list(lower = c(-10.71922419897545, 3992079.665201012, -122297558555498820), upper = c(2.5138054071866653, 2514961932.311824, 57315801992133640))
res[["1893"]] <- list(level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1825: {"family":"binomial","link":"cloglog","level":0.9}
d <- data.frame(s = c(4, 1, 4, 5, 6, 2), f = c(1, 0, 4, 2, 1, 4), x1 = c(1.689, -3.177, 0.528, -0.093, 2.757, -11.198), x2 = c(0.225, 0.184, 0.101, 0.243, 0.798, 1.737), g = c("b", "a", "a", "d", "a", "c"), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(cbind(s, f) ~ x2 + g:x1, family = binomial(link = "cloglog"), data = d, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.9)), ncol = 2)
js <- list(lower = c(NA, NA, NA, NA, NA, NA), upper = c(NA, NA, NA, NA, NA, NA))
res[["1825"]] <- list(level = 0.9, target = qnorm((1 + 0.9) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1852: {"family":"inverse.gaussian","epsilon":1e-8,"maxit":50,"level":0.9,"test":"LRT"}
d <- data.frame(y = c(2.686, 2.823, 1.723, 1.066, 2.831, 1.271, 1.339, 4.388, 2.444, 2.679, 3.868, 1.466, 4.069, 1.582, 1.122, 1.633, 2.569, 1.21, 1.417, 2.385, 1.739, 3.987, 1.667, 1.176, 2.16, 0.451, 2.1, 1.067, 1.499, 1.695), x1 = c(14.006, 0.731, 0.641, 1.693, 15.431, 2.772, 1.525, 21.341, 0.948, 0.482, 3.441, 0.749, 18.377, 1.507, 1.213, 6.276, 20.441, 0.635, 3.468, 0.579, 4.229, 8.011, 0.48, 3.227, 13.707, 2.397, 1.111, 1.479, 1.059, 3.765), x3 = c(14.005, 0.731, 0.641, 1.693, 15.431, 2.772, 1.524, 21.342000000000002, 0.949, 0.483, 3.441, 0.749, 18.375999999999998, 1.507, 1.2120000000000002, 6.277, 20.442, 0.635, 3.469, 0.579, 4.229, 8.01, 0.481, 3.226, 13.707, 2.3979999999999997, 1.111, 1.48, 1.059, 3.766), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = inverse.gaussian(link = "1/mu^2"), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
ci <- matrix(suppressMessages(confint(f, level = 0.9)), ncol = 2)
js <- list(lower = c(NA, NA, NA), upper = c(NA, NA, NA))
res[["1852"]] <- list(level = 0.9, target = qnorm((1 + 0.9) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1866: {"family":"poisson","epsilon":1e-8,"level":0.99,"test":"LRT"}
d <- data.frame(y = c(7, 4, 1, 5, 1, 5, 0, 0, 0, 0, 4, 0, 2, 7, 4), x1 = c(10.674, 9.708, 13.24, 8.911, 9.848, 10.807, 7.42, 6.281, 4.056, 8.193, 11.041, 7.8, 9.2, 11.908, 8.559), x3 = c(10.674, 9.707, 13.239, 8.911, 9.849, 10.807, 7.421, 6.282, 4.055, 8.193, 11.041, 7.7989999999999995, 9.200999999999999, 11.908999999999999, 8.558), o = c(-0.47, -0.054, 0.462, -0.135, -0.149, 0.296, 0.261, -0.096, 0.313, -0.364, 0.062, -0.2, 0.247, 0.404, -0.164), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x3, family = poisson(link = "log"), data = d, offset = o, control = glm.control(epsilon = 1e-8, maxit = 25)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(NA, NA, NA), upper = c(NA, NA, NA))
res[["1866"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1882: {"family":"binomial","link":"probit","maxit":50}
d <- data.frame(y = c(1, 1, 0, 0, 1, 1, 1, 1, 1, 0), x2 = c(1.843, -0.904, -1.231, 0.937, 1.057, 1.543, 0.485, 0.596, 0.025, 0.79), z = c(1.2919999999999998, 2.548, 4.680000000000001, 0.738, 0.271, 0.337, 3.73, 3.8859999999999997, 2.029, 0.851), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ log(z) + x2, family = binomial(link = "probit"), data = d, control = glm.control(epsilon = 1e-8, maxit = 50)))
ci <- matrix(suppressMessages(confint(f, level = 0.95)), ncol = 2)
js <- list(lower = c(-1.0789519822144247, -0.8262858564435756, -0.5766079203323788), upper = c(NA, 2.091573734301091, 2.3798339804364677))
res[["1882"]] <- list(level = 0.95, target = qnorm((1 + 0.95) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

# case 1804: {"family":"Gamma","link":"inverse","epsilon":1e-10,"maxit":50,"level":0.99,"test":"LRT"}
d <- data.frame(y = c(5700000, 27400000.000000004, 26000000, 74700000, 58099999.99999999, 340400000, 241100000, 14600000, 173700000, 242499999.99999997, 1200000, 5700000, 1000000, 40000000, 77800000, 174500000, 26400000, 10100000, 91300000, 277000000, 2700000, 45200000, 184300000, 1600000, 4200000, 129600000, 22800000, 100200000, 240099999.99999997, 234500000.00000003), x1 = c(99999999.663, 99999999.731, 99999999.653, 99999999.542, 100000001.553, 100000001.182, 100000000.939, 100000000.595, 99999999.289, 100000000.04, 100000000.094, 99999999.569, 100000000.228, 100000000.252, 99999999.894, 100000002.318, 99999998.608, 99999999.774, 100000001.763, 100000000.072, 100000001.269, 99999999.092, 100000000.021, 100000001.987, 100000000.942, 99999999.766, 100000001.744, 100000000.071, 99999999.36, 100000001.455), x2 = c(0.427, -0.389, 0.461, 0.856, -0.744, 0.618, -1.62, -0.929, -0.781, -0.387, -0.111, -0.018, 0.922, 2.213, 0.119, -0.857, 0.173, -0.763, 0.111, 0.719, -1.236, 0.458, -0.821, -1.04, 2.031, 0.352, 0.532, -2.681, 0.289, 0.048), x4 = c(100000000.09, 99999999.34200001, 100000000.114, 100000000.398, 100000000.809, 100000001.8, 99999999.31899999, 99999999.666, 99999998.508, 99999999.65300001, 99999999.983, 99999999.551, 100000001.15, 100000002.465, 100000000.013, 100000001.46100001, 99999998.78099999, 99999999.011, 100000001.874, 100000000.791, 100000000.03299999, 99999999.55, 99999999.2, 100000000.947, 100000002.973, 100000000.118, 100000002.27600001, 99999997.39, 99999999.649, 100000001.50299999), stringsAsFactors = FALSE)
f <- suppressWarnings(glm(y ~ x1 + x2 + x4, family = Gamma(link = "inverse"), data = d, control = glm.control(epsilon = 1e-10, maxit = 50)))
ci <- matrix(suppressMessages(confint(f, level = 0.99)), ncol = 2)
js <- list(lower = c(NA, NA, NA, NA), upper = c(NA, NA, NA, NA))
res[["1804"]] <- list(level = 0.99, target = qnorm((1 + 0.99) / 2),
  zJsLower = num(vapply(seq_along(js$lower), function(k) zat(f, k, js$lower[k]), 0)),
  zJsUpper = num(vapply(seq_along(js$upper), function(k) zat(f, k, js$upper[k]), 0)),
  zRLower = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 1]), 0)),
  zRUpper = num(vapply(seq_len(nrow(ci)), function(k) zat(f, k, ci[k, 2]), 0)),
  rLower = num(ci[, 1]), rUpper = num(ci[, 2]), jsLower = num(js$lower), jsUpper = num(js$upper))

cat(toJSON(list(R = R.version.string, cases = res), auto_unbox = TRUE, digits = NA, na = "string"))
