# 1.35.0 metafor, the rest, experiment 10: escalc's PLN and PR with zero counts (add, to), and edges of rma.glmm's
# RR, RD, PLN and PR: all events, a table without events, coding, t tests, a moderator for RD (log 4).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) { w <- character(0); r <- tryCatch(withCallingHandlers(e, warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err))); if (is.list(r)) r$warnings <- w; r }
info <- function(f) list(beta = unname(as.vector(f$beta)), se = unname(f$se), zval = unname(f$zval), pval = unname(f$pval),
  ci.lb = unname(f$ci.lb), ci.ub = unname(f$ci.ub), tau2 = f$tau2, sigma2 = f$sigma2,
  QE.Wld = f$QE.Wld, QE.LRT = f$QE.LRT, QM = f$QM, QMp = f$QMp, I2 = f$I2, H2 = f$H2,
  k = f$k, p = f$p, fitstats = unname(as.matrix(fitstats(f))), yi = unname(as.vector(f$yi)), vi = unname(as.vector(f$vi)))
esc <- function(...) { e <- escalc(...); list(yi = as.vector(e$yi), vi = as.vector(e$vi)) }
x <- c(0, 3, 5, 2, 8, 1, 20); n <- c(20, 25, 30, 15, 40, 22, 20)
out$x <- x; out$n <- n
for (m in c("PLN", "PR")) {
  out[[paste0("esc", m)]] <- try1(esc(m, xi = x, ni = n))
  out[[paste0("esc", m, "all")]] <- try1(esc(m, xi = x, ni = n, to = "all"))
  out[[paste0("esc", m, "none")]] <- try1(esc(m, xi = x, ni = n, to = "none"))
  out[[paste0("esc", m, "if0all")]] <- try1(esc(m, xi = x, ni = n, to = "if0all", add = 0.25))
  out[[paste0("esc", m, "mi")]] <- try1(esc(m, xi = x, mi = n - x))
}
b <- dat.bcg
out$RRt <- try1(info(rma.glmm(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, test = "t")))
out$RRcod1 <- try1(info(rma.glmm(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, coding = 1)))
out$RDmodsEE <- try1(info(rma.glmm(measure = "RD", ai = tpos, bi = tneg, ci = cpos, di = cneg, mods = ~ ablat, data = b, method = "EE")))
ai <- c(0, 4, 6, 3, 10); bi <- c(20, 30, 25, 40, 35); ci <- c(0, 8, 9, 7, 15); di <- c(22, 28, 30, 38, 30)
out$tab <- list(ai = ai, bi = bi, ci = ci, di = di)
out$RR00 <- try1(info(rma.glmm(measure = "RR", ai = ai, bi = bi, ci = ci, di = di)))
out$RR00ee <- try1(info(rma.glmm(measure = "RR", ai = ai, bi = bi, ci = ci, di = di, method = "EE")))
out$RRrs <- try1(info(rma.glmm(measure = "RR", ai = ai, bi = bi, ci = ci, di = di, model = "UM.RS", method = "EE")))
out$PLNx <- try1(info(rma.glmm(measure = "PLN", xi = x[-7], ni = n[-7])))
out$PLNee <- try1(info(rma.glmm(measure = "PLN", xi = x, ni = n, method = "EE")))
out$PRee <- try1(info(rma.glmm(measure = "PR", xi = x, ni = n, method = "EE")))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
