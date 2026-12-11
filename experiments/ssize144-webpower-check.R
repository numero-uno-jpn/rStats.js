# 1.44.0: the outside reader's formula for wp.correlation (experiments/ssize144-webpower-chatgpt-answer.md) against
# WebPower's outputs, and its EZR power forms against the EZR sample sizes (consistency) and the published paired example.
suppressPackageStartupMessages(library(WebPower))
cpow <- function(n, r, p = 0, rho0 = 0, alpha = 0.05, alt = "two.sided") {
  m <- n - 1 - p; d <- n - 3 - p
  mu <- sqrt(d) * (atanh(r) + r / (2 * m) * (1 + (5 + r^2) / (4 * m) + (11 + 2 * r^2 + 3 * r^4) / (8 * m^2)) -
    atanh(rho0) - rho0 / (2 * m))
  s <- sqrt(d / m * (1 + (4 - r^2) / (2 * m) + (22 - 6 * r^2 - 3 * r^4) / (6 * m^2)))
  if (alt == "greater") pnorm((mu - qnorm(1 - alpha)) / s)
  else if (alt == "less") pnorm((-mu - qnorm(1 - alpha)) / s)
  else pnorm((mu - qnorm(1 - alpha / 2)) / s) + pnorm((-mu - qnorm(1 - alpha / 2)) / s)
}
cases <- list(list(50, .3), list(50, .3, alt = "greater"), list(50, .3, alt = "less"), list(50, -.3, alt = "less"),
  list(50, .3, p = 2), list(50, .3, rho0 = .1), list(10, .5), list(50, .3, alpha = .01), list(50, .3, rho0 = .5),
  list(50, 0), list(5, 0), list(5, 0, alt = "greater"), list(5, .5, rho0 = .5), list(10, .6, rho0 = .2, alt = "greater"),
  list(1000, .5, rho0 = .5), list(8, -.7, p = 3), list(30, -.4, rho0 = -.1, alt = "less"), list(30, -.4))
worst <- 0
for (cs in cases) {
  a <- list(n = cs[[1]], r = cs[[2]], p = if (is.null(cs$p)) 0 else cs$p, rho0 = if (is.null(cs$rho0)) 0 else cs$rho0,
            alpha = if (is.null(cs$alpha)) 0.05 else cs$alpha, alternative = if (is.null(cs$alt)) "two.sided" else cs$alt)
  w <- wp.correlation(n = a$n, r = a$r, p = a$p, rho0 = a$rho0, alpha = a$alpha, alternative = a$alternative)$power
  g <- cpow(a$n, a$r, a$p, a$rho0, a$alpha, a$alternative)
  worst <- max(worst, abs(g / w - 1))
  cat(sprintf("n=%g r=%g p=%g rho0=%g alpha=%g %s: WebPower %.17g mine %.17g rel %.2e\n", a$n, a$r, a$p, a$rho0,
              a$alpha, a$alternative, w, g, g / w - 1))
}
cat("worst relative difference:", worst, "\n")
# solved n and r: WebPower's (a root search with its tolerance) against mine solved tightly
wn <- wp.correlation(n = NULL, r = 0.3, power = 0.8)$n
mn <- uniroot(function(n) cpow(n, 0.3) - 0.8, c(5, 1e4), tol = 1e-12)$root
wr <- wp.correlation(n = 50, r = NULL, power = 0.8)$r
mr <- uniroot(function(r) cpow(50, r) - 0.8, c(1e-6, 1 - 1e-6), tol = 1e-12)$root
cat(sprintf("solve n: WebPower %.17g mine %.17g; solve r: WebPower %.17g mine %.17g\n", wn, mn, wr, mr))

# EZR's power forms (answer, part 2): at the unrounded sample size of the matching EZR formula (answer 2), the power
# should come back to the target (no correction; one-sided and two-sided by alpha/k)
za <- function(alpha, k) qnorm(1 - alpha / k)
for (k in 1:2) {
  p0 <- .3; p1 <- .5; n3 <- (za(.05, k) * sqrt(p0 * (1 - p0)) + qnorm(.8) * sqrt(p1 * (1 - p1)))^2 / (p1 - p0)^2
  pw3 <- pnorm((sqrt(n3) * abs(p1 - p0) - za(.05, k) * sqrt(p0 * (1 - p0))) / sqrt(p1 * (1 - p1)))
  q1 <- .5; q2 <- .6; r <- 2; pb <- (q1 + r * q2) / (1 + r); D <- abs(q1 - q2)
  n4 <- (za(.05, k) * sqrt((1 + r) * pb * (1 - pb)) + qnorm(.8) * sqrt(r * q1 * (1 - q1) + q2 * (1 - q2)))^2 / (r * D^2)
  pw4 <- pnorm((D * sqrt(r * n4) - za(.05, k) * sqrt((1 + r) * pb * (1 - pb))) / sqrt(r * q1 * (1 - q1) + q2 * (1 - q2)))
  n8 <- (1 + 1 / r) * (za(.05, k) + qnorm(.8))^2 * (40 / 15)^2
  pw8 <- pnorm(15 / 40 * sqrt(n8 / (1 + 1 / r)) - za(.05, k))
  ev <- function(l, a, T) if (a == 0) 1 - exp(-l * T) else 1 - (exp(-l * (T - a)) - exp(-l * T)) / (l * a)
  l1 <- -log(.435); l2 <- -log(.527); lb <- (l1 + l2) / 2; Q1 <- 1 / (1 + r); Q2 <- r / (1 + r)
  A <- function(l) l^2 / ev(l, 3, 5)
  n11 <- (za(.05, k) * sqrt(A(lb) * (1 / Q1 + 1 / Q2)) + qnorm(.8) * sqrt(A(l1) / Q1 + A(l2) / Q2))^2 / ((1 + r) * (l1 - l2)^2)
  pw11 <- pnorm((sqrt(n11 * (1 + r)) * abs(l1 - l2) - za(.05, k) * sqrt(A(lb) * (1 / Q1 + 1 / Q2))) / sqrt(A(l1) / Q1 + A(l2) / Q2))
  cat(sprintf("EZR k=%d: power at the unrounded n: item3 %.15g item4 %.15g item8 %.15g item11 %.15g\n", k, pw3, pw4, pw8, pw11))
}
cat(sprintf("paired example (published 0.929): %.6f\n", power.t.test(n = 50, delta = 42, sd = 84.98, type = "paired")$power))
