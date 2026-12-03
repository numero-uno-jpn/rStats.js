# 1.35.0 crr with cengroup, second probe (experiments/feat135-diag-log.md): small designed inputs, one subject of
# group 2 moved through group 1's times. The candidate variance formulas, written here from Fine and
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
t <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12)
s <- c(1, 2, 0, 1, 2, 0, 1, 1, 2, 0, 1, 0)
z <- cbind(c(0.5, -1, 0.3, 1.2, -0.4, 0.8, -0.2, 0.1, 0.9, -0.7, 0.4, -1.1))
# group 2: a censored subject placed at time 3.5, 6.5 (between others) or 12.5 (after all)
for (pos in c(0.5, 3.5, 6.5, 9.5, 12.5)) for (st in c(0, 2, 1)) {
  tt <- c(t, pos); ss <- c(s, st); zz <- rbind(z, 0.3); gg <- c(rep(1, 12), 2)
  f <- crr(tt, ss, zz, cengroup = gg)
  meatR <- drop(f$inf %*% f$var %*% f$inf)
  m <- drop(cand(tt, ss, zz, gg, f$coef, TRUE, TRUE, TRUE))
  mNoLast <- drop(cand(tt, ss, zz, gg, f$coef, TRUE, TRUE, TRUE, lastrule = FALSE))
  cat(sprintf("pos %4.1f status %d: R meat %.10g  per-group %.10g  ratio %.10g (no last rule %.10g)\n", pos, st, meatR, m, meatR / m, mNoLast))
}
# group 2: two subjects
for (pos in list(c(3.5, 6.5), c(3.5, 12.5), c(0.5, 6.5))) for (st in list(c(0, 0), c(2, 0), c(0, 2))) {
  tt <- c(t, pos); ss <- c(s, st); zz <- rbind(z, cbind(c(0.3, -0.6))); gg <- c(rep(1, 12), 2, 2)
  f <- crr(tt, ss, zz, cengroup = gg)
  meatR <- drop(f$inf %*% f$var %*% f$inf)
  m <- drop(cand(tt, ss, zz, gg, f$coef, TRUE, TRUE, TRUE))
  cat(sprintf("pos %s status %s: R meat %.10g  per-group %.10g  ratio %.10g\n", paste(pos, collapse = ","), paste(st, collapse = ","), meatR, m, meatR / m))
}
