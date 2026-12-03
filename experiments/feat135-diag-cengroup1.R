# 1.35.0 crr with cengroup (experiments/feat135-diag-log.md): candidate variance formulas, written here from Fine and
# Gray (1999, section 3 and the appendix) generalised to censoring groups, against crr's var on designed inputs.
# meat = inf %*% var %*% inf (R's sandwich) is compared with sum_i (eta_i + psi_i)(eta_i + psi_i)'.
suppressPackageStartupMessages(library(cmprsk))
options(digits = 12)
cand <- function(t, s, z, g, beta, qgroup, pigroup, hazgroup, lastrule = TRUE) {
  n <- length(t); z <- as.matrix(z); p <- ncol(z)
  groups <- unique(g)
  # censoring KM per group: G_g(u-)
  Gminus <- function(u, gg) { idx <- g == gg; tt <- t[idx]; cc <- s[idx] == 0
    times <- sort(unique(tt[cc])); S <- 1
    for (v in times) { if (v >= u) break; S <- S * (1 - sum(tt == v & cc) / sum(tt >= v)) }
    S }
  lastTime <- sapply(groups, function(gg) max(t[g == gg])); names(lastTime) <- groups
  uf <- sort(unique(t[s == 1]))
  W <- matrix(0, length(uf), n)
  for (j in seq_along(uf)) for (i in 1:n) {
    u <- uf[j]
    W[j, i] <- if (t[i] >= u) 1 else if (s[i] == 2) { if (lastrule && u > lastTime[as.character(g[i])]) 0 else { d <- Gminus(t[i], g[i]); if (d == 0) 0 else Gminus(u, g[i]) / d } } else 0
  }
  lp <- drop(z %*% beta)
  eta <- matrix(0, n, p); RF <- W; ZB <- matrix(0, length(uf), p); D <- numeric(length(uf))
  for (j in seq_along(uf)) {
    rf <- W[j, ] * exp(lp); s0 <- sum(rf); zb <- colSums(rf * z) / s0; ZB[j, ] <- zb
    d <- sum(t == uf[j] & s == 1); D[j] <- d; RF[j, ] <- rf / s0
    for (i in 1:n) eta[i, ] <- eta[i, ] + (z[i, ] - zb) * ((t[i] == uf[j] & s[i] == 1) - RF[j, i] * d)
  }
  psi <- matrix(0, n, p)
  times <- sort(unique(t))
  for (v in times) {
    for (gg in groups) {
      inQ <- if (qgroup) g == gg else rep(TRUE, n)
      q <- rep(0, p)
      for (i in which(inQ & t < v & s == 2)) for (j in which(uf >= v)) q <- q + (z[i, ] - ZB[j, ]) * RF[j, i] * D[j]
      inPi <- if (pigroup) g == gg else rep(TRUE, n)
      risk <- sum(inPi & t >= v); if (risk == 0) next
      inH <- if (hazgroup) g == gg else rep(TRUE, n)
      rh <- sum(inH & t >= v); dl <- if (rh == 0) 0 else sum(inH & t == v & s == 0) / rh
      for (i in which(g == gg)) psi[i, ] <- psi[i, ] + q / risk * ((t[i] == v & s[i] == 0) - (t[i] >= v) * dl)
    }
  }
  # (without groups the loop over groups counts every subject once with the pooled terms)
  crossprod(eta + psi)
}
check <- function(label, t, s, z, g) {
  f <- crr(t, s, z, cengroup = g); f0 <- crr(t, s, z)
  meatR <- f$inf %*% f$var %*% f$inf
  cat("==", label, " coef", f$coef, " (no groups", f0$coef, ")\n")
  for (qg in c(TRUE, FALSE)) for (pg in c(TRUE, FALSE)) for (hg in c(TRUE, FALSE)) {
    m <- cand(t, s, z, g, f$coef, qg, pg, hg)
    cat(sprintf("q %d pi %d haz %d: max rel diff %.3g\n", qg, pg, hg, max(abs(m - meatR)) / max(abs(meatR))))
  }
  m1 <- cand(t, s, z, rep(1, length(t)), f0$coef, TRUE, TRUE, TRUE)
  cat("pooled check (no groups):", max(abs(m1 - f0$inf %*% f0$var %*% f0$inf)) / max(abs(m1)), "\n")
  # eta only (no psi)
  invisible(NULL)
}
set.seed(3)
n <- 40
t <- round(rexp(n), 2); z <- cbind(rnorm(n)); g <- rep(1:2, each = 20)
s <- sample(0:2, n, replace = TRUE)
check("random", t, s, z, g)
# group 2 without censoring
s2 <- s; s2[g == 2 & s2 == 0] <- 2; check("group 2 uncensored", t, s2, z, g)
# group 2 without competing events
s3 <- s; s3[g == 2 & s3 == 2] <- 0; check("group 2 no competing", t, s3, z, g)
# group 2 has only failures of type 1 and censorings after its failures
# a single group label
check("one group", t, s, z, rep(7, n))
# groups whose times interleave less: group 2 all later than group 1
t4 <- t; t4[g == 2] <- t4[g == 2] + 10; check("group 2 later", t4, s, z, g)
t5 <- t; t5[g == 1] <- t5[g == 1] + 10; check("group 1 later", t5, s, z, g)
