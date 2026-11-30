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
out <- list(version = R.version.string)
mk <- function(v, g, nb = NULL) {
  g <- factor(g); vals <- sort(unique(v)); T <- table(factor(v, levels = vals), g)
  list(ev = matrix(as.vector(T), nrow = length(vals)), ce = matrix(0, length(vals), nlevels(g)))
}
x <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1); y <- c(2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
d <- data.frame(v = c(x, y), g = factor(rep(c("a", "b"), c(8, 7))))
for (lk in c("logit", "probit", "cloglog", "loglog")) out[[paste0("two_", lk)]] <- compare("two", list(mk(d$v, d$g)), lk, free1way(v ~ g, data = d, link = lk))
dt <- data.frame(v = c(1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 1, 2, 2, 3, 3, 3), g = factor(rep(c("a", "b"), c(10, 6))))
out$ties_logit <- compare("ties", list(mk(dt$v, dt$g)), "logit", free1way(v ~ g, data = dt))
d3 <- data.frame(v = c(2.1, 3.3, 1.8, 4.4, 5.1, 6.2, 5.9, 7.7, 8.1, 3.9, 4.6, 6.8, 2.5, 4.1, 6.0, 7.2), g = factor(rep(c("a", "b", "c", "a"), c(4, 4, 4, 4))))
d3$g <- factor(c(rep("a", 5), rep("b", 6), rep("c", 5)))
out$k3_logit <- compare("k3", list(mk(d3$v, d3$g)), "logit", free1way(v ~ g, data = d3))
out$k3_cloglog <- compare("k3", list(mk(d3$v, d3$g)), "cloglog", free1way(v ~ g, data = d3, link = "cloglog"))
# strata: UCBAdmissions
ucb <- lapply(1:6, function(i) list(ev = matrix(UCBAdmissions[, , i], nrow = 2, dimnames = NULL), ce = matrix(0, 2, 2)))
# free1way(UCBAdmissions): response = Admit (first dim), groups = Gender (second dim), blocks = Dept
ucb <- lapply(1:6, function(i) list(ev = matrix(as.vector(UCBAdmissions[, , i]), 2, 2), ce = matrix(0, 2, 2)))
out$ucb_logit <- compare("ucb", ucb, "logit", free1way(UCBAdmissions))
# a stratified ordered example
set.seed(4)
blk <- rep(1:3, c(6, 7, 5)); gg <- factor(c(rep(c("a", "b"), 3), rep(c("a", "b"), c(3, 4)), c("a", "a", "b", "b", "b")))
vv <- c(2, 3, 1, 4, 5, 6, 1, 3, 2, 2, 4, 5, 6, 3, 4, 2, 5, 6)
dd <- data.frame(v = vv, g = gg, b = factor(blk))
vals <- sort(unique(dd$v))
st <- lapply(split(dd, dd$b), function(s) { T <- table(factor(s$v, levels = vals), s$g); list(ev = matrix(as.vector(T), length(vals), 2), ce = matrix(0, length(vals), 2)) })
out$strat_logit <- compare("strat", st, "logit", free1way(v ~ g | b, data = dd))
# censored
lung2 <- data.frame(time = c(5, 8, 12, 3, 9, 15, 7, 4, 11, 6, 14, 10), status = c(1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1), grp = factor(rep(c("a", "b"), each = 6)))
vals <- sort(unique(lung2$time))
evt <- table(factor(lung2$time[lung2$status == 1], levels = vals), lung2$grp[lung2$status == 1])
cet <- table(factor(lung2$time[lung2$status == 0], levels = vals), lung2$grp[lung2$status == 0])
ct <- list(list(ev = matrix(as.vector(evt), length(vals), 2), ce = matrix(as.vector(cet), length(vals), 2)))
for (lk in c("logit", "cloglog")) out[[paste0("cens_", lk)]] <- compare("cens", ct, lk, free1way(Surv(time, status) ~ grp, data = lung2, link = lk), cens = TRUE)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
