# feat135-arrows1.R: comparison arrows of plot(emm, comparisons = TRUE, plotit = FALSE) with designed inputs
# (1.35.0, emmeans, arrows experiment 1). Means and covariance matrices are given directly with emmobj (df = Inf,
# adjust = "none"), so each margin of error e_ij = qnorm(0.975) SE(d_ij) and each difference d_ij is chosen freely:
# equal e; e13 varied at fixed means; one mean varied at fixed e; the scale and a shift of a case; small
# perturbations of e (linearity); 4 means; and the vignette's constructed example (warnings and the error).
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
arr <- function(m, e, V = NULL, ...) {
  k <- length(m)
  if (is.null(V)) V <- mkV(mkE(k, e))
  obj <- emmobj(m, V, levels = list(A = paste0("a", seq_len(k))), linfct = diag(k), df = Inf)
  p <- as.data.frame(plot(obj, comparisons = TRUE, plotit = FALSE, adjust = "none", ...))
  pr <- as.data.frame(summary(pairs(obj), infer = TRUE, adjust = "none"))
  list(m = m, e = e, V = V, plot = p[, c("A", "the.emmean", "SE", "lcmpl", "rcmpl")], pairs = pr[, c("contrast", "estimate", "SE", "asymp.LCL", "asymp.UCL", "p.value")])
}
# 2 means
out$k2a <- run(arr(c(0, 0.3), 1))
out$k2b <- run(arr(c(0, 2), 1.7))
# 3 means, equal e
out$eq3a <- run(arr(c(0, 0.4, 2), c(1, 1, 1)))
out$eq3b <- run(arr(c(0, 1.2, 1.5), c(1, 1, 1)))
# 3 means: e13 varied at fixed means (0, 0.8, 1.9), e12 = 1, e23 = 1.1
for (v in c(0.9, 1.0, 1.05, 1.1, 1.2, 1.3, 1.5, 1.8)) out[[paste0("e13_", v)]] <- run(arr(c(0, 0.8, 1.9), c(1, v, 1.1)))
# 3 means: the middle mean varied at fixed e = (1, 1.2, 1.1)
for (a in c(0.05, 0.2, 0.5, 0.8, 1.0, 1.2, 1.5, 1.8, 1.95)) out[[paste0("mid_", a)]] <- run(arr(c(0, a, 2), c(1, 1.2, 1.1)))
# 3 means: the largest mean varied at fixed e = (1, 1.2, 1.1)
for (b in c(0.9, 1.0, 1.3, 1.6, 2.2, 3, 5, 20)) out[[paste0("top_", b)]] <- run(arr(c(0, 0.8, b), c(1, 1.2, 1.1)))
# scale and shift of the case e13 = 1.2
out$sc10 <- run(arr(10 * c(0, 0.8, 1.9), 10 * c(1, 1.2, 1.1)))
out$sc001 <- run(arr(0.01 * c(0, 0.8, 1.9), 0.01 * c(1, 1.2, 1.1)))
out$shift <- run(arr(100 + c(0, 0.8, 1.9), c(1, 1.2, 1.1)))
# linearity in e at fixed means: e12 and e23 perturbed
for (dl in c(-2e-3, -1e-3, 1e-3, 2e-3)) {
  out[[paste0("pe12_", dl)]] <- run(arr(c(0, 0.8, 1.9), c(1 + dl, 1.2, 1.1)))
  out[[paste0("pe23_", dl)]] <- run(arr(c(0, 0.8, 1.9), c(1, 1.2, 1.1 + dl)))
  out[[paste0("pe13_", dl)]] <- run(arr(c(0, 0.8, 1.9), c(1, 1.2 + dl, 1.1)))
}
# d equal to e for one pair, and d - e the same for all pairs (e13 = e12 + e23 + c)
out$deq12 <- run(arr(c(0, 1, 1.9), c(1, 1.2, 1.1)))
out$dmc <- run(arr(c(0, 1.5, 3), c(1, 2.5, 1)))
out$dmc2 <- run(arr(c(0, 1.2, 3), c(0.8, 2.6, 1.3)))
# 4 means: independent means (diagonal V)
v4 <- c(0.04, 0.09, 0.0625, 0.0225)
out$k4ind <- run(arr(c(0, 0.5, 0.9, 1.6), NULL, V = diag(v4)))
out$k4ind_b <- run(arr(c(0, 0.2, 1.3, 1.5), NULL, V = diag(v4)))
out$k4eq <- run(arr(c(0, 0.5, 0.9, 1.6), NULL, V = diag(rep(0.05, 4))))
# 4 means: general e (e_ij = the distance between points in the plane, so the covariance is valid)
px <- c(0, 0.45, 0.8, 1.3); py <- c(0, 0.1, -0.2, 0.15); Ep <- sqrt(outer(px, px, "-")^2 + outer(py, py, "-")^2)
out$k4line <- run(arr(c(0, 0.6, 1.1, 1.9), Ep[upper.tri(Ep)][order(row(Ep)[upper.tri(Ep)])], V = NULL))
# the vignette's constructed example
m6 <- c(6.1, 4.5, 5.4, 6.3, 5.5, 6.7)
se2 <- c(.3, .4, .37, .41, .23, .48)^2
lev <- list(A = c("a1", "a2", "a3"), B = c("b1", "b2"))
mkmat <- function(V, rho = 0, indexes = list(1:3, 4:6)) { sd <- sqrt(diag(V)); for (i in indexes) V[i, i] <- (1 - rho) * diag(sd[i]^2) + rho * outer(sd[i], sd[i]); V }
vig <- function(rho) {
  foo <- emmobj(m6, mkmat(diag(se2), rho), levels = lev, linfct = diag(6))
  list(plot = as.data.frame(plot(foo, CIs = FALSE, comparisons = TRUE, plotit = FALSE)), pairs = as.data.frame(summary(pairs(foo), infer = TRUE)))
}
out$vig0 <- run(vig(0))
out$vig3 <- run(vig(0.3))
out$vig6 <- run(vig(0.6))
out$vig8 <- run(vig(0.8))
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"))
