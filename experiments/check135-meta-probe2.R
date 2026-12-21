# 1.35.0 check135-meta probe 2 (experiments/check135-meta-log.md): the second designed check of three differences left
# open by probe 1 (the QE of a model without intercept, R2 of equal-effects models, the profile likelihood interval of
# fits by other estimators), on the data of cases of experiments/fuzz135-meta.R (written in here). Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(metafor) })
out <- list()
n17 <- function(v) sprintf("%.17g", v)
yi <- c(0.0003204, 0.0002669, 0.0003742, 0.000409, 0.0003955, 0.0003003, 0.0003123, 0.0002839, 0.0002764, 0.0003146, 0.0003216, 0.0003749, 0.0002868, 0.000315, 0.0002735, 0.000286, 0.0004019, 0.0002464, 0.0005685, 0.0002951); vi <- c(1.601e-7, 1.004e-7, 1.993e-8, 2.718e-7, 1.144e-7, 5.437e-9, 3.983e-8, 4.13e-8, 8.862e-8, 3.774e-8, 9.876e-9, 1.837e-7, 8.683e-8, 7.48e-9, 4.716e-8, 2.345e-8, 1.302e-7, 3.943e-7, 4.398e-7, 1.203e-8)
x <- c(0.75, -1.22, 1.1, 0.68, -0.98, 0.75, -0.89, -1.35, -1.29, 1.07, -0.06, -1.02, 0.76, -0.2, -1.53, 0.27, 0.15, 1.28, -0.7, 0.05)
f <- rma(yi, vi, mods = x, intercept = FALSE, method = "EE")
out$A410 <- list(QE = n17(f$QE), pearson2 = n17(sum(residuals(f, type = "pearson")^2)), fitted_minus_bx = n17(range(fitted(f) - as.vector(f$beta) * x)), X = n17(range(model.matrix(f) - x)), QE_withint = n17(rma(yi, vi, mods = x, method = "EE")$QE), QE_noint_x2 = n17(rma(yi, vi, mods = cbind(x, x^2), intercept = FALSE, method = "EE")$QE), k = f$k, p = f$p, dfQE = f$k - f$p)
yi <- c(-0.00005873, 0.00002446, -0.00001941, 0.0000431, -0.00005353, 0.00004618, 4.684e-7, 0.00000234, 0.000001652, 0.00001723); vi <- c(4.577e-8, 6.679e-8, 9.928e-8, 1.007e-7, 4.408e-8, 1.387e-8, 1.307e-8, 4.054e-8, 5.819e-9, 4.927e-8)
x <- c(0.2, -0.29, 0.08, -1.38, -0.88, 0, -0.08, -0.12, -0.12, 0.55)
f <- rma(yi, vi, mods = x, intercept = FALSE, method = "REML")
out$A499 <- list(QE = n17(f$QE), pearson2 = n17(sum(residuals(f, type = "pearson")^2)), fitted_minus_bx = n17(range(fitted(f) - as.vector(f$beta) * x)), X = n17(range(model.matrix(f) - x)), QE_withint = n17(rma(yi, vi, mods = x, method = "REML")$QE), QE_noint_x2 = n17(rma(yi, vi, mods = cbind(x, x^2), intercept = FALSE, method = "REML")$QE), k = f$k, p = f$p, dfQE = f$k - f$p)
yi <- c(0.0007758, -0.00001456, 0.0005596, 0.0001256, 0.00004182, 0.0003808, 0.0003104, 0.0002946, 0.0003972, 0.0005268, 0.0001366, 0.0007337, 0.0001026, 0.0004523, 0.0003592); vi <- c(2.096e-7, 4.338e-8, 1.065e-7, 3.572e-8, 5.077e-8, 7.774e-9, 3.594e-8, 1.929e-7, 1.038e-8, 9.886e-8, 1.678e-8, 2.096e-7, 3.476e-8, 6.219e-9, 1.793e-7)
x <- c(-0.11, -1.1, -0.69, -0.35, -0.05, 0.88, -0.18, 0.63, 0.02, -0.32, -0.27, 1.1, 0.61, -0.53, -1.26)
g <- c("b", "b", "b", "b", "a", "a", "b", "c", "b", "b", "a", "b", "a", "c", "a")
r2 <- sapply(c("DL", "HE", "HS", "HSk", "SJ", "ML", "REML", "EB", "PM"), function(mt) { a <- rma(yi, vi, method = mt)$tau2; b <- rma(yi, vi, mods = model.matrix(~ x + g)[, -1, drop = FALSE], method = mt)$tau2; 100 * max(0, (a - b) / a) })
f <- rma(yi, vi, mods = model.matrix(~ x + g)[, -1, drop = FALSE], method = "EE")
out$B321 <- list(R2 = n17(f$R2), byMethod = as.list(n17(r2)), I2 = n17(f$I2), QE = n17(f$QE), QEnull = n17(rma(yi, vi, method = "EE")$QE))
yi <- c(-1230, -410.1, -710.2, -1462, -1110, -1177, -89.4, -1008, -1375, -1108, -760.5, 1041); vi <- c(191.9, 38460, 25140, 5794000, 3657, 21970, 227500, 51370, 176100, 18170, 939.6, 1255000)
x <- c(0.49, 0.81, 0.79, 0.84, -0.05, 0.63, 1.19, -0.36, 1.22, 0.57, 0.84, 1.68)
x2 <- c(0.46, 0.45, 0.15, 0.37, 0.94, 0.85, 0.82, 0.57, 0.13, 0.95, 0.24, 0.98)
r2 <- sapply(c("DL", "HE", "HS", "HSk", "SJ", "ML", "REML", "EB", "PM"), function(mt) { a <- rma(yi, vi, method = mt)$tau2; b <- rma(yi, vi, mods = cbind(x, x2), method = mt)$tau2; 100 * max(0, (a - b) / a) })
f <- rma(yi, vi, mods = cbind(x, x2), method = "FE")
out$B343 <- list(R2 = n17(f$R2), byMethod = as.list(n17(r2)), I2 = n17(f$I2), QE = n17(f$QE), QEnull = n17(rma(yi, vi, method = "FE")$QE))
yi <- c(-2.221, -2.39, -2.869, -0.4376, -1.509, -0.6344, -1.772, 0.1454, -1.581, -1.466, -1.399, -1.744, -0.1875, -2.138, 0.4424, -1.348, -1.725, 0.5331, -0.01204, -2.656, -0.03543, -0.2932, 1.057, -1.247, -0.3703, -0.3871, -0.2226, -0.8912, -0.2353, -0.5332); vi <- c(0.09151, 0.005323, 0.01016, 0.01321, 0.1145, 0.00852, 0.2098, 0.03169, 0.005926, 0.2023, 0.06413, 0.01685, 0.02084, 0.05211, 0.006771, 0.0439, 0.01476, 0.008399, 0.04217, 0.08935, 0.01893, 0.03794, 0.2349, 0.03519, 0.01297, 0.01939, 0.05344, 0.05562, 0.1482, 0.439)
x <- c(0.59, 0.2, 0.71, -1.1, -1.87, -1.03, -0.7, -0.53, 1.96, 0.9, -0.27, 0.76, 1.64, -0.16, 0.28, -2.01, 0.88, -1.11, 0.82, -1.88, -2.04, -1.73, -0.21, 1.42, -0.19, -0.55, 1.93, -0.56, 1.96, -0.84)
r2 <- sapply(c("DL", "HE", "HS", "HSk", "SJ", "ML", "REML", "EB", "PM"), function(mt) { a <- rma(yi, vi, method = mt)$tau2; b <- rma(yi, vi, mods = x, method = mt)$tau2; 100 * max(0, (a - b) / a) })
f <- rma(yi, vi, mods = x, method = "FE")
out$B418 <- list(R2 = n17(f$R2), byMethod = as.list(n17(r2)), I2 = n17(f$I2), QE = n17(f$QE), QEnull = n17(rma(yi, vi, method = "FE")$QE))
yi <- c(0.03184, -1.017, -0.8092, 2.606, -1.689, -1.601, -0.9069, -1.769, -0.8197, -1.034); vi <- c(4.183, 0.007554, 0.02186, 4.417, 0.2743, 0.3981, 0.0001478, 0.8289, 0.002937, 0.005311)
x <- c(-0.82, -0.24, 0.96, -2.63, 1.41, 2.06, -0.76, -3.34, 0.55, 0.28)
mm <- x; f <- rma(yi, vi, mods = mm, method = "PM", test = "knha")
ci0 <- confint(f, type = "PL", level = 90, control = list(tol = 1e-12))$random[1, ]
lrE <- function(t, m) { ft0 <- rma(yi, vi, mods = mm, method = m, tau2 = f$tau2); ft <- rma(yi, vi, mods = mm, method = m, tau2 = t); 2 * (as.numeric(logLik(ft0)) - as.numeric(logLik(ft))) }
out$F743 <- list(R = n17(ci0), cutoff = n17(qchisq(90 / 100, 1)), MLest_at_R = n17(sapply(ci0[2:3], lrE, m = "ML")), REMLest_at_R = n17(sapply(ci0[2:3], lrE, m = "REML")))
yi <- c(0.4055, -0.06475, 1.511, -0.7854); vi <- c(0.02644, 0.0411, 0.04884, 0.02006)
x <- c(-0.73, 0.47, -0.14, -0.97)
mm <- x; f <- rma(yi, vi, mods = mm, method = "EB", test = "knha")
ci0 <- confint(f, type = "PL", level = 95, control = list(tol = 1e-12))$random[1, ]
lrE <- function(t, m) { ft0 <- rma(yi, vi, mods = mm, method = m, tau2 = f$tau2); ft <- rma(yi, vi, mods = mm, method = m, tau2 = t); 2 * (as.numeric(logLik(ft0)) - as.numeric(logLik(ft))) }
out$F800 <- list(R = n17(ci0), cutoff = n17(qchisq(95 / 100, 1)), MLest_at_R = n17(sapply(ci0[2:3], lrE, m = "ML")), REMLest_at_R = n17(sapply(ci0[2:3], lrE, m = "REML")))
yi <- c(0.4045, 0.2642, 0.6253, 0.3232, 0.4722, 1.001, 0.5107, 0.3148, 0.6474, 0.8301, -0.4011, 0.4267, 0.843, 0.28, 0.08235, 0.5114, 0.2074, 0.1501, 0.274, 0.3794); vi <- c(0.03815, 0.02888, 0.0204, 0.02887, 0.04245, 0.03864, 0.02716, 0.02039, 0.046, 0.02458, 0.04629, 0.04734, 0.03011, 0.02873, 0.03429, 0.02211, 0.03533, 0.04969, 0.04001, 0.04737)
x <- c(-0.58, 0.07, -0.64, -0.19, -1.57, 0.06, -1.02, -1.49, -0.57, -0.99, 0.05, 1.09, -0.78, -1.01, 0.95, 0.49, -0.05, 0.17, -0.15, -0.32)
mm <- x; f <- rma(yi, vi, mods = mm, method = "SJ", test = "z")
ci0 <- confint(f, type = "PL", level = 95, control = list(tol = 1e-12))$random[1, ]
lrE <- function(t, m) { ft0 <- rma(yi, vi, mods = mm, method = m, tau2 = f$tau2); ft <- rma(yi, vi, mods = mm, method = m, tau2 = t); 2 * (as.numeric(logLik(ft0)) - as.numeric(logLik(ft))) }
out$F742 <- list(R = n17(ci0), cutoff = n17(qchisq(95 / 100, 1)), MLest_at_R = n17(sapply(ci0[2:3], lrE, m = "ML")), REMLest_at_R = n17(sapply(ci0[2:3], lrE, m = "REML")))
yi <- c(0.04496, -0.1764, 0.1236, -0.2514, 0.1152, 0.3354, 0.1418, -0.5874); vi <- c(0.02828, 0.02501, 0.03209, 0.03002, 0.0454, 0.02947, 0.02372, 0.03884)
x <- c(-1.14, 0.03, -0.18, 1.16, 0.11, -0.43, 0.18, -1.67)
g <- c("a", "c", "c", "a", "a", "b", "c", "a")
mm <- model.matrix(~ x + g)[, -1, drop = FALSE]; f <- rma(yi, vi, mods = mm, method = "HSk", test = "z")
ci0 <- confint(f, type = "PL", level = 95, control = list(tol = 1e-12))$random[1, ]
lrE <- function(t, m) { ft0 <- rma(yi, vi, mods = mm, method = m, tau2 = f$tau2); ft <- rma(yi, vi, mods = mm, method = m, tau2 = t); 2 * (as.numeric(logLik(ft0)) - as.numeric(logLik(ft))) }
out$F801 <- list(R = n17(ci0), cutoff = n17(qchisq(95 / 100, 1)), MLest_at_R = n17(sapply(ci0[2:3], lrE, m = "ML")), REMLest_at_R = n17(sapply(ci0[2:3], lrE, m = "REML")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
