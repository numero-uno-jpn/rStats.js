# 1.33.0 experiment 6f (censored data again: the jump points of the control distribution are the EVENT bins only; a
# censored observation sees F at the last event bin at or before it; theta of the last event bin is free only when a
# censored observation is at or after it). 6e header follows.
# 1.33.0 experiment 6e (ties between events and censorings at the same time: the likelihood convention; the 6d
# Permutation candidate missed there). 6d header follows.
# 1.33.0 experiment 6d (censored data, the Permutation statistic; copied from 6c's functions): 6c matched everything
# for censored data except the Permutation statistic, whose scores need the null MLE of the control distribution
# (the Kaplan-Meier-like estimate), not the pooled empirical distribution. Candidate scores: event a_j =
# -(g(th_j) - g(th_{j-1})) / (F_j - F_{j-1}), censored c_j = g(th_j) / (1 - F_j), th = null MLE cut points.
# (6c header follows.)
# 1.33.0 experiment 6c: candidate rules for free1way, written from the help page (the model F_k(y) = G(theta(y) -
# delta_k), G the inverse link: logistic, normal, 1 - exp(-exp(z)) (cloglog), exp(-exp(-z)) (loglog); the empirical
# likelihood sum n_jk log(F_k(j) - F_k(j-1)); the control distribution's cut points theta as nuisance parameters per
# stratum), and the statistics: Wald, LRT, Rao (score with the profile information at the null) and Permutation (the
# linear rank statistic with the model's score a_j = -(g(q_j) - g(q_{j-1})) / (F_j - F_{j-1}), F_j the pooled
# distribution function of the stratum, q = Q(F), with the permutation covariance
# SS / (N (N - 1)) (N diag(n) - n n') summed over strata, SS = sum of the squared centred scores of the observations).
# Everything is computed by my own code (optim, optimHess) and compared with free1way's output in the same run.
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(survival))
G <- list(logit = list(cdf = plogis, pdf = dlogis, q = qlogis),
          probit = list(cdf = pnorm, pdf = dnorm, q = qnorm),
          cloglog = list(cdf = function(z) 1 - exp(-exp(z)), pdf = function(z) exp(z - exp(z)), q = function(p) log(-log(1 - p))),
          loglog = list(cdf = function(z) exp(-exp(-z)), pdf = function(z) exp(-z - exp(-z)), q = function(p) -log(-log(p))))

# censored candidate: tabs[[b]] = list(ev, ce) (bins x groups)
fit_c2 <- function(tabs, link, fixdelta = FALSE, mu = 0) {
  g <- G[[link]]; K <- ncol(tabs[[1]]$ev)
  info <- lapply(tabs, function(t) {
    E <- which(rowSums(t$ev) > 0); nb <- nrow(t$ev)
    if (!length(E)) return(NULL)
    lastfree <- sum(t$ce[seq(E[length(E)], nb), ]) > 0
    m <- sapply(seq_len(nb), function(j) sum(E <= j))
    list(t = t, E = E, ix = m, nfree = if (lastfree) length(E) else length(E) - 1, lastfree = lastfree)
  })
  info <- info[!sapply(info, is.null)]
  thetas <- function(par, b) { i <- info[[b]]; off <- (if (fixdelta) 0 else K - 1) + (if (b > 1) sum(sapply(info[seq_len(b - 1)], function(x) x$nfree)) else 0); s <- par[off + seq_len(i$nfree)]; th <- if (length(s)) cumsum(c(s[1], exp(s[-1]))) else numeric(0); if (!i$lastfree) c(th, Inf) else th }
  nll <- function(par) {
    delta <- if (fixdelta) rep(mu, K - 1) else par[seq_len(K - 1)]; d <- c(0, delta); tot <- 0
    for (b in seq_along(info)) { i <- info[[b]]; th <- thetas(par, b)
      for (k in 1:K) { F <- g$cdf(th - d[k]); P <- diff(c(0, F))
        tot <- tot + sum(i$t$ev[i$E, k] * log(P)); cc <- i$t$ce[, k]; mm <- i$ix
        Fc <- c(0, F)[mm + 1]; tot <- tot + sum(cc * log(1 - Fc)) } }
    if (!is.finite(tot)) return(1e10)
    -tot
  }
  start <- if (fixdelta) numeric(0) else rep(0, K - 1)
  for (b in seq_along(info)) { i <- info[[b]]; m <- rowSums(i$t$ev[i$E, , drop = FALSE]); Fm <- cumsum(m) / (sum(m) + sum(i$t$ce) + 1)
    th0 <- g$q(Fm[seq_len(i$nfree)]); start <- c(start, if (length(th0)) c(th0[1], log(pmax(diff(th0), 1e-3))) else numeric(0)) }
  o <- optim(start, nll, method = "BFGS", control = list(reltol = 1e-15, maxit = 5000))
  o <- optim(o$par, nll, method = "BFGS", control = list(reltol = 1e-15, maxit = 5000))
  H <- optimHess(o$par, nll)
  list(par = o$par, ll = -o$value, H = H, info = info, thetas = thetas, nll = nll, K = K)
}
perm_c2 <- function(nul, link) {
  g <- G[[link]]; K <- nul$K; Tt <- rep(0, K - 1); E0 <- rep(0, K - 1); V <- matrix(0, K - 1, K - 1)
  for (b in seq_along(nul$info)) {
    i <- nul$info[[b]]; th <- nul$thetas(nul$par, b); Fm <- g$cdf(th); gm <- ifelse(is.finite(th), g$pdf(th), 0)
    Fp <- c(0, Fm[-length(Fm)]); gp <- c(0, gm[-length(gm)])
    a <- -(gm - gp) / (Fm - Fp)
    cscore <- c(0, ifelse(Fm < 1, gm / (1 - Fm), 0))[i$ix + 1]
    ev <- i$t$ev[i$E, , drop = FALSE]; ce <- i$t$ce
    n <- colSums(ev) + colSums(ce); N <- sum(n)
    allsc <- c(rep(a, rowSums(ev)), rep(cscore, rowSums(ce)))
    sc <- sapply(1:K, function(k) sum(ev[, k] * a) + sum(ce[, k] * cscore))
    abar <- mean(allsc); SS <- sum((allsc - abar)^2)
    Tt <- Tt + sc[-1]; E0 <- E0 + n[-1] * abar
    V <- V + SS / (N * (N - 1)) * (N * diag(n[-1], K - 1) - tcrossprod(n[-1]))
  }
  list(z = (Tt - E0) / sqrt(diag(V)), stat = as.vector(t(Tt - E0) %*% solve(V) %*% (Tt - E0)))
}
mkc <- function(time, status, grp) {
  vals <- sort(unique(time))
  evt <- table(factor(time[status == 1], levels = vals), grp[status == 1]); cet <- table(factor(time[status == 0], levels = vals), grp[status == 0])
  list(list(ev = matrix(as.vector(evt), length(vals), nlevels(grp)), ce = matrix(as.vector(cet), length(vals), nlevels(grp))))
}
out <- list(version = R.version.string)
cases <- list(
  lung2 = data.frame(time = c(5, 8, 12, 3, 9, 15, 7, 4, 11, 6, 14, 10), status = c(1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1), grp = factor(rep(c("a", "b"), each = 6))),
  d2 = data.frame(time = c(1, 2, 2, 3, 3, 4, 2, 2, 3, 5, 5, 6), status = c(1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1), grp = factor(rep(c("a", "b"), each = 6))),
  d3 = data.frame(time = c(1, 2, 2, 3, 4, 2, 3, 3, 5, 6), status = c(1, 1, 0, 1, 1, 1, 0, 1, 1, 1), grp = factor(rep(c("a", "b"), each = 5))),
  d4 = data.frame(time = c(1, 2, 3, 4, 5, 6, 7, 8, 2, 3, 5, 6, 8, 9, 10, 11, 12), status = c(1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1), grp = factor(rep(c("a", "b", "c"), c(5, 6, 6)))))
for (nm in names(cases)) for (lk in c("logit", "cloglog")) out[[paste(nm, lk)]] <- tryCatch({
  dd <- cases[[nm]]; tb <- mkc(dd$time, dd$status, dd$grp)
  f1 <- free1way(Surv(time, status) ~ grp, data = dd, link = lk)
  full <- fit_c2(tb, lk); nul <- fit_c2(tb, lk, fixdelta = TRUE); pm <- perm_c2(nul, lk); K <- nlevels(dd$grp)
  Vd <- solve(full$H)[seq_len(K - 1), seq_len(K - 1), drop = FALSE]
  list(coef_cand = full$par[seq_len(K - 1)], coef_R = as.vector(coef(f1)), ll_cand = full$ll, ll_R = as.vector(logLik(f1)), vcov_cand = as.vector(Vd), vcov_R = as.vector(vcov(f1)),
    lrt_cand = 2 * (full$ll - nul$ll), lrt_R = as.vector(summary(f1, test = "LRT")$statistic), perm_cand = if (K == 2) pm$z else pm$stat, perm_R = as.vector(summary(f1, test = "Permutation")$statistic), table_dim = dim(f1$table))
}, error = function(e) conditionMessage(e))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
