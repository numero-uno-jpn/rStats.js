# The outside reader's formulas for EZR's sample size items (answer 2) against the numbers printed in
# "EZR による医学統計入門" 3rd ed. (as the reader reported them). Only qnorm/pnorm/log/exp; no package.
za <- function(alpha, m) qnorm(1 - alpha / m); zb <- function(power) qnorm(power)
it3 <- function(p1, p2, alpha, power, m, cc) {
  n <- ceiling((za(alpha, m) * sqrt(p1 * (1 - p1)) + zb(power) * sqrt(p2 * (1 - p2)))^2 / (p2 - p1)^2)
  if (cc) n <- ceiling(n + 2 / abs(p2 - p1)); n }
it4 <- function(p1, p2, alpha, power, m, r, cc) {
  pb <- (p1 + r * p2) / (1 + r); d <- abs(p1 - p2)
  n <- (za(alpha, m) * sqrt((1 + r) * pb * (1 - pb)) + zb(power) * sqrt(r * p1 * (1 - p1) + p2 * (1 - p2)))^2 / (r * d^2)
  ceiling(if (cc) n + (1 + r) / (r * d) else n) }
it5 <- function(p1, p2, delta, alpha, power, m) {
  pb <- (p1 + p2) / 2
  ceiling((za(alpha, m) * sqrt(2 * pb * (1 - pb)) + zb(power) * sqrt(p1 * (1 - p1) + p2 * (1 - p2)))^2 / (p1 - p2 - delta)^2) }
it8 <- function(diff, sd, alpha, power, m, r) ceiling((1 + 1 / r) * (za(alpha, m) + zb(power))^2 * (sd / abs(diff))^2)
it9 <- function(diff, delta, sd, alpha, power, m) ceiling(2 * ((za(alpha, m) + zb(power)) * sd / (diff + delta))^2)
ev <- function(l, a, T) if (a == 0) 1 - exp(-l * T) else 1 - (exp(-l * (T - a)) - exp(-l * T)) / (l * a)
it11 <- function(a, T, t, s1, s2, alpha, power, m, r) {
  l1 <- -log(s1) / t; l2 <- -log(s2) / t; lb <- (l1 + l2) / 2; Q1 <- 1 / (1 + r); Q2 <- r / (1 + r)
  P0 <- lb^2 / ev(lb, a, T); P1 <- l1^2 / ev(l1, a, T); P2 <- l2^2 / ev(l2, a, T)
  n <- (za(alpha, m) * sqrt(P0 * (1 / Q1 + 1 / Q2)) + zb(power) * sqrt(P1 / Q1 + P2 / Q2))^2 / ((1 + r) * (l1 - l2)^2)
  c(ceiling(n), ceiling(r * n)) }
it12 <- function(a, T, t, s1, s2, sl, alpha, power, m, r) {
  l1 <- -log(s1) / t; l2 <- -log(s2) / t; l3 <- -log(sl) / t; D <- log(l2 / l3); Q1 <- 1 / (1 + r); Q2 <- r / (1 + r)
  n <- (za(alpha, m) + zb(power))^2 / D^2 * (1 / (Q1 * ev(l1, a, T)) + 1 / (Q2 * ev(l2, a, T)))
  c(ceiling(n * Q1), ceiling(n * Q2)) }
cat("3 (book 45):", it3(0.3, 0.5, 0.05, 0.8, 1, TRUE), "\n")
cat("4 (book 325):", it4(0.5, 0.6, 0.05, 0.8, 1, 1, TRUE), "\n")
cat("5 (book 409):", it5(0.07, 0.07, 0.05, 0.025, 0.8, 1), "\n")
cat("8 (book 112):", it8(15, 40, 0.05, 0.8, 2, 1), "\n")
cat("9 (book 138):", it9(0, 3, 10, 0.05, 0.8, 1), "\n")
cat("11 (book 256):", it11(3, 5, 1, 0.435, 0.527, 0.05, 0.8, 2, 1), "\n")
cat("12 (book 384, text 386):", it12(3, 5, 1, 0.3, 0.3, 0.236, 0.05, 0.8, 1, 1), "\n")
