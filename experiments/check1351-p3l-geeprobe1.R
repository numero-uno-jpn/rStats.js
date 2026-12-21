# 1.35.1 P3 (p3l), BUG-reg-13: geepack's weighted moment estimates of the working correlation for ar1, unstructured
# and userdefined (rStats.js takes each pair's product with the weight w_j w_k, as geepack's exchangeable; not yet
# checked for these three). Gaussian fits of the data of check1351-p3k-geeprobe2 (eight clusters of four, waves
# 1, 2, 4, 5) with and without the weights, tight controls; for unstructured and userdefined also candidate moments
# from R's own fitted values and scale. Public calls and their printed results only.
suppressPackageStartupMessages(library(geepack))
f17 <- function(v) paste(formatC(v, digits = 17, format = "g"), collapse = " ")
x1 <- c(-0.655, 0.894, 1.1, 2.476, 1.585, -2.208, -3.785, 0.977, 2.933, 2.82, -1.154, 1.019, 0.537, -4.233, 3.999, -6.936,
  -1.332, 3.232, -0.791, -2.931, -1.079, -0.427, 1.857, 3.945, 2.502, 1.146, 2.872, -0.141, -0.366, -0.351, -0.146, -1.436)
x2 <- c(0.913, 0.713, 0.407, 0.084, 0.222, 0.105, 0.68, 0.421, 1, 0.587, 0.054, 0.72, 0.652, 0.071, 0.333, 0.371, 0.022,
  0.417, 0.182, 0.494, 0.078, 0.884, 0.621, 0.842, 0.163, 0.592, 0.696, 0.848, 0.041, 0.341, 0.866, 0.93)
w <- c(2, 4, 3, 1, 3, 1, 2, 5, 5, 3, 3, 5, 1, 5, 1, 1, 3, 3, 2, 5, 3, 3, 1, 2, 5, 2, 2, 4, 5, 4, 1, 2)
id <- rep(1:8, each = 4)
wave <- rep(c(1, 2, 4, 5), 8)
# a response with a within-cluster correlation (a cluster effect and a lag-1 term)
y <- round(2 + 0.3 * x1 - 0.5 * x2 + rep(c(0.5, -0.3, 0.8, -0.2, 0.1, -0.6, 0.4, 0), each = 4) + cos(1:32) * 0.8 + c(0, cos(1:31)) * 0.5, 3)
d <- data.frame(y = y, x1 = x1, x2 = x2, id = id, wave = wave, w = w)
cat("y", f17(y), "\n")
# userdefined: adjacent pairs, the others
z <- do.call(rbind, lapply(1:8, function(g) do.call(rbind, lapply(1:3, function(j) do.call(rbind, lapply((j + 1):4, function(k) c(as.numeric(k - j == 1), as.numeric(k - j > 1))))))))
TIGHT <- geese.control(epsilon = 1e-12, maxit = 500)
for (cs in c("ar1", "unstructured", "userdefined")) for (wt in c("none", "w")) {
  f <- if (wt == "w") geeglm(y ~ x1 + x2, id = id, waves = wave, data = d, weights = w, corstr = cs, zcor = if (cs == "userdefined") z else NULL, control = TIGHT)
    else geeglm(y ~ x1 + x2, id = id, waves = wave, data = d, corstr = cs, zcor = if (cs == "userdefined") z else NULL, control = TIGHT)
  sc <- summary(f)$dispersion$Estimate
  cat(cs, wt, "coef", f17(coef(f)), "\n")
  cat(cs, wt, "alpha", f17(summary(f)$corr$Estimate), "\n")
  cat(cs, wt, "scale", f17(sc), "\n")
  cat(cs, wt, "vcov", f17(vcov(f)), "\n")
  if (cs != "ar1") {
    r <- d$y - fitted(f); ww <- if (wt == "w") d$w else rep(1, 32)
    # per position of the pair (j, k) in a cluster: candidates
    a1 <- a2 <- a3 <- numeric(0); s1 <- s2 <- s3 <- c1 <- c2 <- numeric(6); n <- 0
    pos <- 0
    for (j in 1:3) for (k in (j + 1):4) {
      pos <- pos + 1
      for (g in 1:8) {
        a <- (g - 1) * 4 + j; b <- (g - 1) * 4 + k
        s1[pos] <- s1[pos] + ww[a] * ww[b] * r[a] * r[b]; c1[pos] <- c1[pos] + ww[a] * ww[b]
        s2[pos] <- s2[pos] + sqrt(ww[a] * ww[b]) * r[a] * r[b]; c2[pos] <- c2[pos] + sqrt(ww[a] * ww[b])
        s3[pos] <- s3[pos] + r[a] * r[b]
      }
    }
    cat(cs, wt, "cand ww/sum(ww)", f17(s1 / c1 / sc), "\n")
    cat(cs, wt, "cand sqrtww/8", f17(s2 / 8 / sc), "\n")
    cat(cs, wt, "cand sqrtww/sum(sqrtww)", f17(s2 / c2 / sc), "\n")
    cat(cs, wt, "cand unweighted/8", f17(s3 / 8 / sc), "\n")
  }
}
