# 1.29.0 experiment 9: pbirthday's approximation for coincident >= 3 (designed probes, log section 9). The help page
# says the formula is approximate for coincident > 2 (Diaconis and Mosteller 1989). lambda = -log(1 - P) against
# the Poisson means n^k / (c^(k-1) k!) and choose(n, k) / c^(k-1): their ratios over n / c show the correction.
# qbirthday against pbirthday (the smallest n with P >= prob).
suppressPackageStartupMessages(library(jsonlite))
grid <- expand.grid(n = c(5, 10, 20, 40, 80, 160, 320), cl = c(50, 365, 1000), k = c(3, 4, 5))
grid$p <- mapply(function(n, cl, k) pbirthday(n, classes = cl, coincident = k), grid$n, grid$cl, grid$k)
grid$lambda <- -log1p(-grid$p)
grid$m1 <- grid$n^grid$k / (grid$cl^(grid$k - 1) * factorial(grid$k))
grid$m2 <- choose(grid$n, grid$k) / grid$cl^(grid$k - 1)
grid$r1 <- grid$lambda / grid$m1
grid$r2 <- grid$lambda / grid$m2
q <- expand.grid(prob = c(0.01, 0.1, 0.5, 0.9, 0.99), cl = c(30, 365), k = c(2, 3, 4))
q$n <- mapply(function(prob, cl, k) qbirthday(prob, classes = cl, coincident = k), q$prob, q$cl, q$k)
q$p_at_n <- mapply(function(n, cl, k) pbirthday(n, classes = cl, coincident = k), q$n, q$cl, q$k)
q$p_at_nm1 <- mapply(function(n, cl, k) pbirthday(n - 1, classes = cl, coincident = k), q$n, q$cl, q$k)
edge <- list(
  p_n_le_k = c(pbirthday(2, coincident = 3), pbirthday(3, coincident = 3)),
  p_big = c(pbirthday(731, coincident = 3), pbirthday(1000, coincident = 3), pbirthday(365 * 2 + 1, coincident = 3)),
  p_k1 = tryCatch(pbirthday(5, coincident = 1), error = function(e) conditionMessage(e)),
  p_c1 = pbirthday(2, classes = 1),
  q_1 = qbirthday(1), q_k4 = qbirthday(coincident = 4), q_k10 = qbirthday(coincident = 10), q_c30 = qbirthday(classes = 30, coincident = 3),
  p_150_4 = pbirthday(150, coincident = 4), p_1000_100 = pbirthday(1000, coincident = 100),
  p_nonint = pbirthday(23.5), q_prob0 = qbirthday(0), p_n0 = pbirthday(0)
)
cat(toJSON(list(grid = grid, q = q, edge = edge), digits = NA, dataframe = "rows"))
