# feat135-arrows2.R: comparison arrows, experiment 2 (1.35.0, emmeans). Same set-up as feat135-arrows1.R (emmobj,
# df = Inf, adjust = "none"). Probes whether the arrows depend on anything besides the d_ij and e_ij (the individual
# SEs, with Var(m_i - m_j) held fixed; the order of the levels), the shape of the change between the two regimes seen
# in experiment 1 (e13 from 1.00 to 1.12), nearly equal e, equal d - e for every pair, the 2% limit at the ends of
# the range, and the default adjustment (tukey) with alpha.
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
z <- qnorm(0.975)
# covariance with Var(m_i - m_j) = (E[i, j] / z)^2: V = s J - S / 2 off the diagonal, s on it
mkV <- function(E) {
  S <- (E / z)^2
  s <- 10 * max(S)
  V <- s - S / 2
  diag(V) <- s
  V
}
# E given as the upper triangle by rows: e12, e13, ..., e1k, e23, ...
mkE <- function(k, e) { E <- matrix(0, k, k); E[lower.tri(E)] <- 0; idx <- which(upper.tri(E), arr.ind = TRUE); idx <- idx[order(idx[, 1], idx[, 2]), , drop = FALSE]; E[idx] <- e; E + t(E) }
arr <- function(m, e, V = NULL, add = NULL, ord = NULL, ...) {
  k <- length(m)
  if (is.null(V)) V <- mkV(mkE(k, e))
  if (!is.null(add)) V <- V + outer(add, rep(1, k)) + outer(rep(1, k), add)
  if (!is.null(ord)) { m <- m[ord]; V <- V[ord, ord] }
  obj <- emmobj(m, V, levels = list(A = paste0("a", seq_len(k))), linfct = diag(k), df = Inf)
  p <- as.data.frame(plot(obj, comparisons = TRUE, plotit = FALSE, adjust = "none", ...))
  pr <- as.data.frame(summary(pairs(obj), infer = TRUE, adjust = "none"))
  list(m = m, e = e, V = V, plot = p[, c("A", "the.emmean", "SE", "lcmpl", "rcmpl")], pairs = pr[, c("contrast", "estimate", "SE", "asymp.LCL", "asymp.UCL", "p.value")])
}
# individual SEs changed, Var(m_i - m_j) fixed (V + a 1' + 1 a')
out$base <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1)))
out$add1 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), add = c(1, 0, 0)))
out$add2 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), add = c(0, 2, -0.5)))
out$add3 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), add = c(-1.5, -1.5, -1.5)))
out$add4 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), add = c(-1.7, 0.4, -1.6)))
# order of the levels
out$ord231 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), ord = c(2, 3, 1)))
out$ord321 <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1), ord = c(3, 2, 1)))
# the change between the regimes: e13 from 1.00 to 1.12
for (v in seq(1, 1.12, by = 0.01)) out[[sprintf("f13_%.2f", v)]] <- run(arr(c(0, 0.8, 1.9), c(1, v, 1.1)))
# the same e with the means far from every e (d - e large for all pairs)
for (v in c(1.0, 1.05, 1.1, 1.2)) out[[sprintf("far13_%.2f", v)]] <- run(arr(c(0, 10, 20), c(1, v, 1.1)))
# nearly equal e
for (eps in c(1e-8, 1e-4, 1e-2)) out[[paste0("neq_", eps)]] <- run(arr(c(0, 0.8, 1.9), c(1, 1 + eps, 1)))
# d - e the same for all pairs (e13 = e12 + e23 + c), c = -0.5 and +0.5
out$same_m <- run(arr(c(0, 0.5, 1), c(1, 1.5, 1)))
out$same_p <- run(arr(c(0, 1.5, 3), c(1, 2.5, 1)))
out$same_p2 <- run(arr(c(0, 3, 6), c(2, 4.5, 2)))
# the ends of the range: k = 2 and k = 3 with both outer arrows limited
out$lim2a <- run(arr(c(0, 0.1), 1))
out$lim2b <- run(arr(c(5, 5.2), 1))
out$lim3 <- run(arr(c(0, 0.1, 0.2), c(1, 1.2, 1.1)))
out$lim3b <- run(arr(c(0, 0.15, 0.5), c(1, 1.2, 1.1)))
# the default adjustment (tukey) and alpha
tuk <- function(m, e, ...) {
  k <- length(m); V <- mkV(mkE(k, e))
  obj <- emmobj(m, V, levels = list(A = paste0("a", seq_len(k))), linfct = diag(k), df = Inf)
  p <- as.data.frame(plot(obj, comparisons = TRUE, plotit = FALSE, ...))
  list(plot = p[, c("A", "the.emmean", "SE", "lcmpl", "rcmpl")], pairs = as.data.frame(summary(pairs(obj), infer = TRUE, ...)))
}
out$tukey <- run(tuk(c(0, 0.8, 1.9), c(1, 1.2, 1.1)))
out$tukey_a10 <- run(tuk(c(0, 0.8, 1.9), c(1, 1.2, 1.1), alpha = 0.1))
out$df10 <- run({ k <- 3; V <- mkV(mkE(k, c(1, 1.2, 1.1))); obj <- emmobj(c(0, 0.8, 1.9), V, levels = list(A = paste0("a", 1:3)), linfct = diag(3), df = 10); p <- as.data.frame(plot(obj, comparisons = TRUE, plotit = FALSE, adjust = "none")); list(plot = p[, c("A", "the.emmean", "SE", "lcmpl", "rcmpl")], pairs = as.data.frame(summary(pairs(obj), infer = TRUE, adjust = "none"))) })
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"))
