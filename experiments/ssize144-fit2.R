# 1.44.0 stage 1, candidate E for wp.correlation under rho = 0 (my own formula, base R only): the critical r from
# Fisher's z with the normal quantile, the probability from the exact null distribution of r (t with n - 2 df)
want_two <- c(0.0350418837112723, 0.0483812488806591, 0.0497718528363721, 0.0499769576673746, 0.0499989292035854)
want_gt <- c(0.0384482987795621, 0.0487964770429603, 0.049830967122258, 0.0499829367673497, 0.0499992071005454)
ns <- c(5, 10, 20, 50, 200)
for (sub in c(3)) {
  rc2 <- tanh(qnorm(0.975) / sqrt(ns - sub)); rc1 <- tanh(qnorm(0.95) / sqrt(ns - sub))
  tt <- function(rc) rc * sqrt(ns - 2) / sqrt(1 - rc^2)
  cat("E two:", sprintf("%.3e", 2 * pt(tt(rc2), ns - 2, lower.tail = FALSE) / want_two - 1), "\n")
  cat("E gt :", sprintf("%.3e", pt(tt(rc1), ns - 2, lower.tail = FALSE) / want_gt - 1), "\n")
}
