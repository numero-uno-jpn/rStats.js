
dense <- function(w, phi, theta) { n <- length(w); g <- ARMAacf(ar = phi, ma = theta, lag.max = n - 1)
  psi <- ARMAtoMA(phi, theta, 20000); v <- 1 + sum(psi^2); S <- toeplitz(as.vector(g)) * v; R <- chol(S); z <- backsolve(R, w, transpose = TRUE); s2 <- mean(z^2); -0.5 * (n * log(2 * pi * s2) + 2 * sum(log(diag(R))) + n) }
expand <- function(co, o, s) { p <- o[1]; q <- o[2]; P <- o[3]; Q <- o[4]; a <- c(1, -co[seq_len(p)]); b <- c(1, co[p + seq_len(q)]); A <- 1; B <- 1
  if (P) A <- c(1, rep(0, s - 1), -co[p + q + 1]); if (Q) B <- c(1, rep(0, s - 1), co[p + q + P + 1]); m <- function(u, v) { r <- numeric(length(u) + length(v) - 1); for (i in seq_along(u)) r[i + seq_along(v) - 1] <- r[i + seq_along(v) - 1] + u[i] * v; r }
  list(phi = -m(a, A)[-1], theta = m(b, B)[-1]) }
cat("\n## arima#2400002613\n")
d <- data.frame(
  y = c(1000002.1, 1000002.2, 1000001.5, 1000001.6, 1000001, 1000001.6, 1000002.1, 1000001.8, 1000001.4, 1000001.7, 1000002, 1000002.2, 1000002.1, 1000002.4, 1000002.7, 1000001.7, 1000001.8, 1000002.1, 1000001.6, 1000002.3, 1000001.9, 1000001.8, 1000001.3, 1000001.4, NA, 1000001.7, 1000002.4, 1000002.4, 1000002.3, 1000002.6, 1000001.7, 1000001.7, 1000001.6, 1000001.2, 1000001.6, 1000001.3, 1000001.8, 1000002.1, 1000002.1, 1000001.5, 1000000.8, 1000000, 1000001.2, NA, 1000001.3, 1000001.7, 1000001.5, 1000001.9, 1000000.8, 1000000.9, 1000000.2, 1000000.8, 1000000.8, 1000000.2, 999999.1, 999999.6, 1000000.6, 1000000.6, 1000000.6, 1000001, 1000000.9, 1000001.8, 1000001.9, 1000002.1, 1000002.3, 1000002.5, 1000002.8, 1000002.5, 1000003, 1000003, 1000002.8, 1000003.6, 1000003.9, 1000003.5, 1000004.3, 1000004.4, 1000004.3))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (1) w <- diff(w); if (0) w <- diff(w, 1)
o <- c(1,2,0,0); js <- c(-0.8828075365547566,0.7099648373656331,-0.21199246717795447); r <- suppressWarnings(arima(d$y, order = c(1, 1, 2), method = "CSS-ML", include.mean = FALSE)); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 1); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(1, 1, 2), method = "CSS-ML", include.mean = FALSE))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says -51.815680, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400000750\n")
d <- data.frame(
  y = c(0.0010000021, 0.0010000023, 0.0010000022, 0.0010000024, 0.0010000022, 0.0010000026, 0.0010000027, 0.0010000024, 0.0010000022, 0.0010000022, 0.0010000021, 0.0010000017, 0.0010000015, 0.001000001, 0.0010000009, 0.0010000006, 0.0010000006, 0.0010000009, 0.0010000009, 0.0010000005, 0.0010000003, 0.0010000004, 0.0010000006, 0.0010000012, 0.0010000011, 0.0010000008, 0.0010000009, 0.0010000008, 0.0010000006, 0.0010000007, 0.0010000009, 0.0010000012, 0.0010000008))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (1) w <- diff(w); if (0) w <- diff(w, 1)
o <- c(1,1,0,0); js <- c(-0.7524116241421398,0.9999999999889059); r <- suppressWarnings(arima(d$y, order = c(1, 1, 1), method = "CSS-ML", include.mean = FALSE)); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 1); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(1, 1, 1), method = "CSS-ML", include.mean = FALSE))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says 661.809355, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400002411\n")
d <- data.frame(
  y = c(1000023, 1000033.7, 1000023.7, 1000032.6, 1000019.7, 1000033, 1000023.5, 1000029.5, 1000029.8, 1000024.4, 1000025.2, 1000020.9, 1000027.3, 1000038.1, 1000025.9, 1000030.9, 1000011.9, 1000029.8, 1000029.9, 1000037.8, 1000025.2, 1000016.2, 1000017, 1000020.7, 1000019.6, 1000024.8, 1000023.4, 1000035.9, 1000018.1, 1000033.7, 1000033.4, 1000038.8, 1000025.2, 1000009.8, 1000007, 1000010.5, 1000010.9, 1000017.9, 1000008.3, 1000015.1, 1000012.4, 1000024.9, 1000017, 1000028, 1000016, 1000016.5, 1000028.4, 1000023.7, 1000023.4, 1000031.6, 1000022.5, 1000032.5, 1000018.8, 1000026.9, 1000025.4, 1000032.5))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (0) w <- diff(w); if (1) w <- diff(w, 12)
o <- c(0,2,0,1); js <- c(1.0224848599564256,0.22189136174809446,-0.9999999745914074); r <- suppressWarnings(arima(d$y, order = c(0, 0, 2), seasonal = list(order = c(0, 1, 1), period = 12), method = "ML")); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 12); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(0, 0, 2), seasonal = list(order = c(0, 1, 1), period = 12), method = "ML"))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says -135.134838, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400001907\n")
d <- data.frame(
  y = c(1000000.17, 1000000.74, 1000000.62, 1000000.45, 999999.74, 1000000.9, 1000000.42, 999998.35, 1000000.19, 1000000.12, 1000000.49, 1000000.61, 999999.87, 1000001.14, 1000002.73, 1000004.42, 1000004.78, 1000004.94, 1000004.26, 1000003.22, 1000001.86, 1000001.2, 1000001.74, 1000000.64, 1000000.17, 1000001.01, 1010000.85, 999999.75, 1000000.37, 1000000.14))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (1) w <- diff(w); if (0) w <- diff(w, 1)
o <- c(2,2,0,0); js <- c(-0.9616752505833925,-0.034945542763019775,0.00449026687252416,-0.8452230060377772); r <- suppressWarnings(arima(d$y, order = c(2, 1, 2), method = "CSS-ML")); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 1); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(2, 1, 2), method = "CSS-ML"))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says -260.550741, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400001803\n")
d <- data.frame(
  y = c(36.8, 36.7, 36.8, 36.8, 36.9, 37, 37.1, 37.1, 37.2, 37.1, 37.2, 37.2, 37.3, 37.3, 37.3, 37.4, 37.6, 37.5, 37.5, 37.4, 37.3, 37.2, 37.3, 37.3, 37.4, 37.2, 37.2, 37.2, 37.2, 37.2, 37.2, 37.2, 37.3, 37.3, 37.4, 37.4, 37.5, 37.5, 37.7, 37.8, 38, 38, 38, 38, 38.1, 38, 37.9, 37.9, 38, 37.9, 37.9, 37.9, 38, 37.9, 38, 38, 38.1, 38.1, 38.2, 38.3, 38.4, 38.3, 38.3, 38.3, 38.3, 38.3, 38.3, 38.3, 38.4, 38.3, 38.3, 38.3, 38.4, 3829.9999999999995, 38.4))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (1) w <- diff(w); if (1) w <- diff(w, 4)
o <- c(2,0,0,1); js <- c(-0.9842845460109341,-0.381705701747785,0.06237834591928094); r <- suppressWarnings(arima(d$y, order = c(2, 1, 0), seasonal = list(order = c(0, 1, 1), period = 4), method = "CSS-ML")); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 4); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (2 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(2, 1, 0), seasonal = list(order = c(0, 1, 1), period = 4), method = "CSS-ML"))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says -527.980645, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400007532\n")
d <- data.frame(
  y = c(NA, 0.1000365, 0.1000365, 0.1000366, 0.100037, 0.1000369, 0.1000369, 0.1000369, 0.1000367, 0.1000371, 0.1000365, 0.1000368, 0.100036, 0.1000363, 0.1000368, 0.1000365, 0.1000369, 0.1000362, 0.100037, 0.100036, 0.1000363, 0.100036, 0.1000357, NA, NA, 0.1000356, 0.1000358, 0.1000361, NA, 0.1000364, 0.1000359, 0.1000355, 0.1000352, 0.1000352, 0.1000353, 0.1000354, 0.100035, 0.1000352, 0.1000353, 0.1000354, 0.1000353, 0.1000353, 0.1000355, 0.1000353, 0.1000353, 0.1000354))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (1) w <- diff(w); if (0) w <- diff(w, 1)
o <- c(0,2,0,0); js <- c(-0.45695613104406213,0.224760293891008); r <- suppressWarnings(arima(d$y, order = c(0, 1, 2), method = "ML", include.mean = FALSE)); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 1); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(0, 1, 2), method = "ML", include.mean = FALSE))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says 554.756580, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400003172\n")
d <- data.frame(
  y = c(0.001000214, 0.001000368, 0.001000285, 0.001000272, 0.0010003, NA, 0.001000168, 0.001000075, 0.001000143, NA, 0.001000143, NA, 0.001000184, 0.001000144, 0.001000087, 0.001000128, 0.001000132, 0.001000125, NA, 0.001000251, 0.001000309, 0.001000395, 0.001000385, 0.001000313, 0.001000308, NA, 0.001000336, 0.001000315, 0.0010003, 0.001000306, 0.001000287, 0.001000349, 0.001000334, 0.00100036, 0.001000262, NA, 0.001000301, 0.001000354, 0.001000354, 0.001000369, 0.001000381, 0.001000346, 0.00100027, NA, 0.001000405, NA, 0.00100041, 0.001000394, 0.001000487, 0.0010005, NA, 0.001000338, 0.001000292, 0.001000195, 0.001000313, 0.001000298, 0.001000337, 0.001000316, 0.001000311, NA, 0.001000337, 0.001000279, 0.001000158, NA, 0.001000099, 0.00100021, 0.001000249, 0.00100026, 0.001000421, 0.001000476))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (0) w <- diff(w); if (1) w <- diff(w, 4)
o <- c(1,2,0,1); js <- c(0.7119268668951215,0.2823700720794611,0.14915205123566824,-0.8823342147599667); r <- suppressWarnings(arima(d$y, order = c(1, 0, 2), seasonal = list(order = c(0, 1, 1), period = 4), method = "ML")); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 4); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (1 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(1, 0, 2), seasonal = list(order = c(0, 1, 1), period = 4), method = "ML"))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says 829.757470, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
cat("\n## arima#2400000044p\n")
d <- data.frame(
  y = c(14.6, 10.3, 9.6, 7.4, 7, 2.8, 4.2, 6.6, 9.1, 5.9, 8.7, 9.1, 10.9, 9.1, 10.2, 9.3, 11.5, 6.9, 5.9, 4.5, 4.2, 1.2, 3.8, 3, 6, 2.9, 2, 0.1, 2.1, -0.3, 4.9, 7.7, 9.3, 6.7, 7.6, 6.3, 7, 4.5, 5.8, 7, 9.4, 4.6, 5.9, 5.1, 5.9, 4.4, 7.1, 5.5, 7.5, 5.5, 5.8, 5, 4.8, 0.7, 3.4, 4.1, 8.3))

y <- d$y; if (anyNA(y)) cat("NA in y\n") else { w <- y; if (0) w <- diff(w); if (0) w <- diff(w, 4)
o <- c(2,2,0,1); js <- c(-0.37263149967150666,0.6273593030573767,1.9917885269432574,0.9949342163205819,0.09197123117015153,6.5665400847885405); r <- suppressWarnings(arima(d$y, order = c(2, 0, 2), seasonal = list(order = c(0, 0, 1), period = 4), method = "ML")); x <- mean(y)
dl <- function(co) { k <- sum(o); e <- expand(co[1:k], o, 4); u <- if (length(co) > k) w - co[k + 1] else w; tryCatch(dense(u, e$phi, e$theta), error = function(z) NA) }
y <- y - x; d$y <- if (0 > 0) y else d$y; rc <- suppressWarnings(arima(d$y, order = c(2, 0, 2), seasonal = list(order = c(0, 0, 1), period = 4), method = "ML"))
sc <- d; sc$y <- (d$y) / sd(d$y); 
cat(sprintf("R says %.6f, at R's coef dense %.6f | JS says -101.268593, at JS's coef dense %.6f | R of y - mean: says %.6f dense %.6f\n", r$loglik, dl(coef(r)), dl(js), rc$loglik, dl(coef(rc))))
best <- optim(coef(rc), function(co) { v <- dl(co); if (is.na(v)) 1e10 else -v }, method = "Nelder-Mead", control = list(maxit = 1500, reltol = 1e-13)); cat(sprintf("dense maximum from there %.6f\n", -best$value)); print(rbind(R = coef(r), JS = js, Rmean = coef(rc), best = best$par)) }
