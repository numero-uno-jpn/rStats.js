# check134-C2-misc2.R: follow-up of check134-C2-misc.R: uniroot's "_NOT_ converged" warning (its count with
# extendInt, with maxiter 1, with a root found at the last iteration), and which warnings anova.rq gives itself (the
# fits made before the call, their warnings recorded apart).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages(library(quantreg))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ v <- expr; list(ok = TRUE, value = v) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
ur <- function(...) { u <- uniroot(...); list(root = u$root, iter = u$iter, init.it = u$init.it, estim.prec = u$estim.prec) }
res <- list(R = R.version.string)
sq <- function(x) x^2 - 2
for (m in 1:8) res[[paste0("uniroot_maxiter_", m)]] <- grab(ur(sq, c(0, 2), maxiter = m))
res$uniroot_tol_maxiter <- grab(ur(sq, c(0, 2), maxiter = 6, tol = 1e-12))
lin <- function(x) x - 10
for (m in c(5, 6, 7, 8, 10)) res[[paste0("uniroot_extend_", m)]] <- grab(ur(lin, c(0, 2), extendInt = "yes", maxiter = m))
cub <- function(x) x^3 - 1000
for (m in c(8, 9, 10, 12)) res[[paste0("uniroot_extend_up_", m)]] <- grab(ur(cub, c(0, 2), extendInt = "upX", maxiter = m))
dq <- data.frame(x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12), z = c(2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11),
                 y = c(1.2, 2.1, 2.9, 4.3, 5.1, 5.8, 7.4, 8.0, 8.8, 10.4, 11.1, 11.8))
fit_sep <- grab(rq(y ~ x + z, tau = c(0.25, 0.75), data = dq))
res$fit_sep <- fit_sep[c("warnings")]
fq <- suppressWarnings(rq(y ~ x + z, tau = c(0.25, 0.75), data = dq))
res$anova_sep <- grab({ a <- anova(fq, joint = FALSE); "ok" })
res$anova_joint <- grab({ a <- anova(fq); "ok" })
f1 <- suppressWarnings(rq(y ~ x, data = dq)); f2 <- suppressWarnings(rq(y ~ x + z, data = dq))
res$anova_nested <- grab({ a <- anova(f2, f1); "ok" })
dtie <- data.frame(x = c(1, 1, 2, 2, 3, 3, 4, 4), y = c(1, 2, 2, 3, 3, 4, 4, 5))
g1 <- suppressWarnings(rq(y ~ 1, data = dtie)); g2 <- suppressWarnings(rq(y ~ x, data = dtie))
res$anova_ties_nested <- grab({ a <- anova(g2, g1); "ok" })
gq <- suppressWarnings(rq(y ~ x, tau = c(0.25, 0.5), data = dtie))
res$anova_ties_taus <- grab({ a <- anova(gq); "ok" })
res$summary_ties_taus <- grab({ s <- summary(gq, se = "nid"); "ok" })
dn <- data.frame(x = 1:20, y = c(1, 3, 2, 5, 4, 6, 8, 7, 9, 12, 10, 11, 14, 13, 15, 17, 16, 18, 20, 19))
hq <- suppressWarnings(rq(y ~ x, tau = c(0.1, 0.5, 0.9), data = dn))
res$anova_n20 <- grab({ a <- anova(hq); "ok" })
res$summary_n20 <- grab({ s <- summary(hq, se = "nid"); "ok" })
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
