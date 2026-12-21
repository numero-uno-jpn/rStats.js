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
# tab: list of strata; each is a C x K matrix of counts (events) and optionally a C x K matrix of censored counts
fit_cand <- function(tabs, link, mu = rep(0, ncol(tabs[[1]]$ev) - 1), cens = FALSE, fixdelta = FALSE) {
  g <- G[[link]]; K <- ncol(tabs[[1]]$ev)
  # keep bins with a positive count in the stratum
  tabs <- lapply(tabs, function(t) { keep <- rowSums(t$ev) + rowSums(t$ce) > 0; list(ev = t$ev[keep, , drop = FALSE], ce = t$ce[keep, , drop = FALSE]) })
  tabs <- tabs[sapply(tabs, function(t) nrow(t$ev) > 0 && sum(rowSums(t$ev) > 0) >= 1 && (nrow(t$ev) >= 2 || sum(t$ce) > 0))]
  nth <- sapply(tabs, function(t) if (cens) nrow(t$ev) else nrow(t$ev) - 1)
  unpk <- function(par) {
    delta <- if (fixdelta) mu else par[seq_len(K - 1)]
    off <- if (fixdelta) 0 else K - 1
    th <- list(); for (b in seq_along(tabs)) { s <- par[off + seq_len(nth[b])]; off <- off + nth[b]; th[[b]] <- if (length(s)) cumsum(c(s[1], exp(s[-1]))) else numeric(0) }
    list(delta = delta, th = th)
  }
  nll <- function(par) {
    u <- unpk(par); d <- c(0, u$delta + 0)
    tot <- 0
    for (b in seq_along(tabs)) {
      t <- tabs[[b]]; C <- nrow(t$ev)
      th <- if (cens) u$th[[b]] else c(u$th[[b]], Inf)
      for (k in 1:K) {
        F <- g$cdf(th - d[k]); P <- diff(c(0, F))
        tot <- tot + sum(t$ev[, k] * log(P)) + (if (cens) sum(t$ce[, k] * log(1 - F)) else 0)
      }
    }
    -tot
  }
  # starting values: the pooled distribution
  start <- if (fixdelta) numeric(0) else rep(0, K - 1)
  for (b in seq_along(tabs)) {
    t <- tabs[[b]]; m <- rowSums(t$ev) + rowSums(t$ce); Fm <- cumsum(m) / (sum(m) + 0.5)
    th0 <- g$q(Fm[seq_len(nth[b])]); th0 <- cummax(th0 + seq_along(th0) * 1e-3)
    start <- c(start, if (length(th0)) c(th0[1], log(pmax(diff(th0), 1e-3))) else numeric(0))
  }
  o <- optim(start, nll, method = "BFGS", control = list(reltol = 1e-15, maxit = 5000))
  o <- optim(o$par, nll, method = "BFGS", control = list(reltol = 1e-15, maxit = 5000))
  H <- optimHess(o$par, nll)
  list(par = o$par, ll = -o$value, H = H, K = K, nth = nth, unpk = unpk, nll = nll, tabs = tabs)
}
rank_stat <- function(tabs, link, mu = 0, cens = FALSE) {
  g <- G[[link]]; K <- ncol(tabs[[1]]$ev)
  Tt <- rep(0, K - 1); E <- rep(0, K - 1); V <- matrix(0, K - 1, K - 1)
  for (t in tabs) {
    n <- t$ev + t$ce; m <- rowSums(n); N <- sum(m); if (N < 2) next
    nk <- colSums(n)
    Fm <- cumsum(m) / N; Fprev <- c(0, Fm[-length(Fm)])
    keep <- m > 0
    qm <- g$q(pmin(pmax(Fm, 0), 1)); gm <- ifelse(Fm >= 1 | Fm <= 0, 0, g$pdf(qm)); gprev <- c(0, gm[-length(gm)])
    ev <- rowSums(t$ev) / pmax(m, 1)
    # event score a_j = -(g_j - g_{j-1}) / (F_j - F_{j-1}) ; censored score c_j = g_j / (1 - F_j)
    a <- ifelse(m > 0, -(gm - gprev) / (Fm - Fprev), 0)
    cj <- ifelse(m > 0 & Fm < 1, gm / (1 - Fm), 0)
    # per-cell score
    sc <- matrix(0, nrow(n), K)
    for (k in 1:K) sc[, k] <- (t$ev[, k] * a + t$ce[, k] * cj)
    Tk <- colSums(sc)
    # score per observation
    obs <- c(rep(a, t$ev[, 1] + 0) , NULL)
    allsc <- c(unlist(lapply(seq_len(nrow(n)), function(j) c(rep(a[j], sum(t$ev[j, ])), rep(cj[j], sum(t$ce[j, ]))))))
    abar <- mean(allsc); SS <- sum((allsc - abar)^2)
    Tt <- Tt + Tk[-1]; E <- E + nk[-1] * abar
    V <- V + SS / (N * (N - 1)) * (N * diag(nk[-1], K - 1) - tcrossprod(nk[-1]))
  }
  list(T = Tt, E = E, V = V, stat = as.vector(t(Tt - E) %*% solve(V) %*% (Tt - E)), z = (Tt - E) / sqrt(diag(V)))
}
compare <- function(label, tabs, link, f1, cens = FALSE) {
  full <- fit_cand(tabs, link, cens = cens)
  K <- full$K
  nul <- fit_cand(tabs, link, cens = cens, fixdelta = TRUE)
  Vd <- tryCatch(solve(full$H)[seq_len(K - 1), seq_len(K - 1), drop = FALSE], error = function(e) NA)
  # profile information: H_dd - H_dt H_tt^-1 H_td equals solve(solve(H)[dd]) 
  delta <- full$par[seq_len(K - 1)]
  wald <- as.vector(t(delta) %*% solve(Vd) %*% delta)
  lrt <- 2 * (full$ll - nul$ll)
  # Rao: the score at the null for delta (numerical gradient of the full nll at (0, theta_null)), with profile info
  par0 <- c(rep(0, K - 1), nul$par)
  gr <- numeric(length(par0)); h <- 1e-5
  for (i in seq_along(par0)) { p1 <- par0; p2 <- par0; p1[i] <- p1[i] + h; p2[i] <- p2[i] - h; gr[i] <- (full$nll(p1) - full$nll(p2)) / (2 * h) }
  H0 <- optimHess(par0, full$nll)
  Ud <- -gr[seq_len(K - 1)]
  I0 <- solve(solve(H0)[seq_len(K - 1), seq_len(K - 1), drop = FALSE])
  rao_obs <- as.vector(t(Ud) %*% solve(I0) %*% Ud)
  rs <- rank_stat(tabs, link, cens = cens)
  r <- list(coef_cand = delta, coef_R = as.vector(coef(f1)), ll_cand = full$ll, ll_R = as.vector(logLik(f1)), vcov_cand = as.vector(Vd), vcov_R = as.vector(vcov(f1)),
            wald_cand = wald, lrt_cand = lrt, rao_cand = rao_obs, perm_cand = rs$stat, perm_z_cand = rs$z, score_cand = Ud, ll_null = nul$ll, gradient_nonzero = max(abs(gr[-seq_len(K - 1)])))
  for (tt in c("Permutation", "Wald", "LRT", "Rao")) { s <- summary(f1, test = tt); r[[paste0(tt, "_R")]] <- as.vector(s$statistic) }
  r
}

rank_stat2 <- function(tabs, link, nul) {
  g <- G[[link]]; K <- ncol(tabs[[1]]$ev)
  ths <- nul$unpk(nul$par)$th
  Tt <- rep(0, K - 1); E <- rep(0, K - 1); V <- matrix(0, K - 1, K - 1)
  for (b in seq_along(nul$tabs)) {
    t <- nul$tabs[[b]]; th <- ths[[b]]
    n <- t$ev + t$ce; N <- sum(n); nk <- colSums(n)
    Fm <- g$cdf(th); Fp <- c(0, Fm[-length(Fm)]); gm <- g$pdf(th); gp <- c(0, gm[-length(gm)])
    a <- -(gm - gp) / (Fm - Fp)
    cj <- gm / (1 - Fm)
    allsc <- unlist(lapply(seq_len(nrow(n)), function(j) c(rep(a[j], sum(t$ev[j, ])), rep(cj[j], sum(t$ce[j, ])))))
    sc <- sapply(1:K, function(k) sum(t$ev[, k] * a + t$ce[, k] * cj))
    abar <- mean(allsc); SS <- sum((allsc - abar)^2)
    Tt <- Tt + sc[-1]; E <- E + nk[-1] * abar
    V <- V + SS / (N * (N - 1)) * (N * diag(nk[-1], K - 1) - tcrossprod(nk[-1]))
  }
  list(stat = as.vector(t(Tt - E) %*% solve(V) %*% (Tt - E)), z = (Tt - E) / sqrt(diag(V)), T = Tt, E = E, V = V)
}

out <- list(version = R.version.string)
d2 <- data.frame(time = c(1, 2, 2, 3, 3, 4, 2, 2, 3, 5, 5, 6), status = c(1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1), grp = factor(rep(c("a", "b"), each = 6)))
vals <- sort(unique(d2$time))
evt <- table(factor(d2$time[d2$status == 1], levels = vals), d2$grp[d2$status == 1])
cet <- table(factor(d2$time[d2$status == 0], levels = vals), d2$grp[d2$status == 0])
out$ev <- as.vector(evt); out$ce <- as.vector(cet)
ct2 <- list(list(ev = matrix(as.vector(evt), length(vals), 2), ce = matrix(as.vector(cet), length(vals), 2)))
for (lk in c("logit", "cloglog")) {
  f1 <- free1way(Surv(time, status) ~ grp, data = d2, link = lk)
  full <- fit_cand(ct2, lk, cens = TRUE)
  out[[lk]] <- list(coef_cand = full$par[1], coef_R = as.vector(coef(f1)), ll_cand = full$ll, ll_R = as.vector(logLik(f1)), table_R = as.vector(f1$table), dim_R = dim(f1$table))
}
# R's own table for the censored example: the layout (bins x groups x blocks x event)
f1 <- free1way(Surv(time, status) ~ grp, data = d2, link = "logit")
out$table_dimnames <- dimnames(f1$table)
# a censored observation tied with an event of the same group only
d3 <- data.frame(time = c(1, 2, 2, 3, 4, 2, 3, 3, 5, 6), status = c(1, 1, 0, 1, 1, 1, 0, 1, 1, 1), grp = factor(rep(c("a", "b"), each = 5)))
f3 <- free1way(Surv(time, status) ~ grp, data = d3)
out$d3_table <- as.vector(f3$table); out$d3_dim <- dim(f3$table); out$d3_coef <- as.vector(coef(f3)); out$d3_ll <- as.vector(logLik(f3))
vals <- sort(unique(d3$time))
evt <- table(factor(d3$time[d3$status == 1], levels = vals), d3$grp[d3$status == 1])
cet <- table(factor(d3$time[d3$status == 0], levels = vals), d3$grp[d3$status == 0])
ct3 <- list(list(ev = matrix(as.vector(evt), length(vals), 2), ce = matrix(as.vector(cet), length(vals), 2)))
full3 <- fit_cand(ct3, "logit", cens = TRUE)
out$d3_cand <- c(full3$par[1], full3$ll)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
