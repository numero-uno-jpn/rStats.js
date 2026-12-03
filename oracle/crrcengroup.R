# oracle-platform: amd64
source("/oracle/_anova.R")
suppressPackageStartupMessages(library(cmprsk))

# crr with censoring groups (cengroup; fixture crrCengroup, 1.35.0). Behaviour in oracle/competing-behaviour.md,
# sections 2.6 and "1.35.0". R's fit (coefficients, log pseudo-likelihoods, score, information, residuals) and R's
# variance, which is the sandwich with each group's censoring term computed from the group's own failures only
# (variant 2 of experiments/feat135-diag-cengroup4.R; rCheck = the largest relative difference of that
# reconstruction from R's var), and the reference variance rStats.js returns: the same sandwich with the risk-set
# means' dependence on the group's censoring curve counted through every failure (the linearisation of the
# estimating equation, Fine and Gray 1999, appendix).
#   Arguments: ftime, fstatus (0 censored, 1 the failure of interest, 2 competing), cov1 (matrix), cengroup (labels).
#   Expected: coef, loglik, loglikNull, score, inf, invinf, var, res, uftime, bfitj, n; reference: var, se.

# The sandwich's meat sum_i (eta_i + psi_i)(eta_i + psi_i)' at R's coefficients; psi of each group from its competing
# events, risk sets and censoring martingales; groupFailures TRUE counts only the group's failures in q (cmprsk)
meat <- function(t, s, z, g, beta, groupFailures) {
  n <- length(t); z <- as.matrix(z); p <- ncol(z); groups <- unique(g)
  Gminus <- function(u, gg) { idx <- g == gg; tt <- t[idx]; cc <- s[idx] == 0
    S <- 1; for (v in sort(unique(tt[cc]))) { if (v >= u) break; S <- S * (1 - sum(tt == v & cc) / sum(tt >= v)) }
    S }
  lastTime <- sapply(groups, function(gg) max(t[g == gg])); names(lastTime) <- groups
  uf <- sort(unique(t[s == 1]))
  W <- matrix(0, length(uf), n)
  for (j in seq_along(uf)) for (i in 1:n) {
    u <- uf[j]
    W[j, i] <- if (t[i] >= u) 1 else if (s[i] == 2) {
      if (u > lastTime[as.character(g[i])]) 0 else { d <- Gminus(t[i], g[i]); if (d == 0) 0 else Gminus(u, g[i]) / d }
    } else 0
  }
  lp <- drop(z %*% beta)
  eta <- matrix(0, n, p); RF <- W; ZB <- matrix(0, length(uf), p); D <- numeric(length(uf))
  for (j in seq_along(uf)) {
    rf <- W[j, ] * exp(lp); s0 <- sum(rf); ZB[j, ] <- colSums(rf * z) / s0
    D[j] <- sum(t == uf[j] & s == 1); RF[j, ] <- rf / s0
    for (i in 1:n) eta[i, ] <- eta[i, ] + (z[i, ] - ZB[j, ]) * ((t[i] == uf[j] & s[i] == 1) - RF[j, i] * D[j])
  }
  psi <- matrix(0, n, p)
  for (v in sort(unique(t))) for (gg in groups) {
    q <- rep(0, p)
    for (i in which(g == gg & t < v & s == 2)) for (j in which(uf >= v)) {
      d <- if (groupFailures) sum(t == uf[j] & s == 1 & g == gg) else D[j]
      q <- q + (z[i, ] - ZB[j, ]) * RF[j, i] * d
    }
    risk <- sum(g == gg & t >= v); if (risk == 0) next
    dl <- sum(g == gg & t == v & s == 0) / risk
    for (i in which(g == gg)) psi[i, ] <- psi[i, ] + q / risk * ((t[i] == v & s[i] == 0) - (t[i] >= v) * dl)
  }
  crossprod(eta + psi)
}

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
set.seed(20261203)
sim <- function(n, p, digits, ngroups) {
  x <- matrix(round(rnorm(n * p), 3), n); g <- sample(seq_len(ngroups), n, TRUE)
  t <- rexp(n, 0.2 * exp(0.5 * x[, 1])); c <- rexp(n, c(0.05, 0.15, 0.3)[g])
  st <- ifelse(t <= c, sample(1:2, n, TRUE, prob = c(0.6, 0.4)), 0)
  list(ftime = round(pmin(t, c), digits) + 10^-digits, fstatus = st, cov1 = x, cengroup = g)
}
for (k in 1:3) { d <- sim(60, 2, 1, 2); add(ftime = I(d$ftime), fstatus = I(d$fstatus), cov1 = d$cov1, cengroup = I(d$cengroup)) }
for (k in 1:2) { d <- sim(90, 1, 0, 3); add(ftime = I(d$ftime), fstatus = I(d$fstatus), cov1 = d$cov1, cengroup = I(c("x", "y", "z")[d$cengroup])) }
d <- sim(120, 3, 2, 2); add(ftime = I(d$ftime), fstatus = I(d$fstatus), cov1 = d$cov1, cengroup = I(d$cengroup))
# a group of one failure in the middle of the other's times (its failure's risk-set mean depends on group 1's curve)
t0 <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12); s0 <- c(1, 2, 0, 1, 2, 0, 1, 1, 2, 0, 1, 0)
z0 <- c(0.5, -1, 0.3, 1.2, -0.4, 0.8, -0.2, 0.1, 0.9, -0.7, 0.4, -1.1)
add(ftime = I(c(t0, 6.5)), fstatus = I(c(s0, 1)), cov1 = cbind(c(z0, 0.3)), cengroup = I(c(rep(1, 12), 2)))
# groups whose times do not interleave (the two variants agree)
add(ftime = I(c(t0, t0 + 20)), fstatus = I(c(s0, rev(s0))), cov1 = cbind(c(z0, rev(z0) + 0.1)), cengroup = I(rep(1:2, each = 12)))
# one group (the ungrouped fit)
d <- sim(60, 2, 1, 1); add(ftime = I(d$ftime), fstatus = I(d$fstatus), cov1 = d$cov1, cengroup = I(rep("a", 60)))

mrows <- function(m) lapply(seq_len(nrow(m)), function(i) I(num2str(m[i, ])))
write_htest_fixture("crrCengroup", cases, function(a) {
  t <- unclass(a$ftime); s <- unclass(a$fstatus); g <- unclass(a$cengroup); cov1 <- a$cov1
  z <- crr(t, s, cov1, cengroup = g)
  m2 <- meat(t, s, cov1, g, z$coef, TRUE)
  rCheck <- max(abs(z$invinf %*% m2 %*% z$invinf - z$var)) / max(abs(z$var))
  list(coef = I(num2str(unname(z$coef))), loglik = num2str(z$loglik), loglikNull = num2str(z$loglik.null),
       score = I(num2str(z$score)), inf = mrows(z$inf), invinf = mrows(z$invinf), var = mrows(z$var),
       res = mrows(as.matrix(z$res)), uftime = I(num2str(z$uftime)), bfitj = I(num2str(z$bfitj)), n = z$n,
       rCheck = num2str(rCheck))
}, ref = function(a) {
  t <- unclass(a$ftime); s <- unclass(a$fstatus); g <- unclass(a$cengroup); cov1 <- a$cov1
  z <- crr(t, s, cov1, cengroup = g)
  v <- z$invinf %*% meat(t, s, cov1, g, z$coef, FALSE) %*% z$invinf
  list(var = mrows(v), se = I(num2str(sqrt(diag(v)))))
})
