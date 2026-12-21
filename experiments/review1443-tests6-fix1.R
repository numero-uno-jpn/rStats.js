# 1.44.3 tests6 fixes (Y1-Y7): R's public outputs for the cases fixed (psych, polycor, TOSTER)
suppressMessages({library(psych); library(polycor); library(TOSTER)})
tr <- function(label, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(label, "WARN", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
                error = function(e) { cat(label, "ERR", conditionMessage(e), "\n"); NULL })
  invisible(r)
}
pr <- function(label, v) cat(label, ":", format(signif(v, 10)), "\n")
# Y1: a constant item (psych deletes it)
x3 <- matrix(c(1,2,3, 2,2,4, 3,2,4, 4,2,5, 2,2,3), ncol = 3, byrow = TRUE)
a <- tr("Y1 x3", alpha(x3)); pr("Y1 x3 total", unlist(a$total[1:4])); pr("Y1 x3 drop", a$alpha.drop$raw_alpha)
x4 <- cbind(c(1,2,3,4,2), c(2,2,2,2,2), c(3,4,4,5,3), c(2,2,4,4,3))
a <- tr("Y1 x4", alpha(x4)); pr("Y1 x4 total", unlist(a$total[1:4])); pr("Y1 x4 drop", a$alpha.drop$raw_alpha)
x1 <- cbind(c(1,2,3,4,2), c(2,2,2,2,2), c(5,5,5,5,5))
a <- tr("Y1 one left", alpha(x1)); if (!is.null(a)) { pr("Y1 one left total", unlist(a$total[1:4])); pr("Y1 one left drop", a$alpha.drop$raw_alpha) }
x0 <- cbind(c(2,2,2,2,2), c(5,5,5,5,5))
a <- tr("Y1 none left", alpha(x0)); if (!is.null(a)) pr("Y1 none left total", unlist(a$total[1:4]))
# Y7: two items
x2 <- cbind(c(1,2,3,4,2), c(2,3,3,5,2))
a <- tr("Y7 x2", alpha(x2)); pr("Y7 x2 total", unlist(a$total[1:4])); pr("Y7 x2 drop", a$alpha.drop$raw_alpha)
pr("Y7 cov/var", c(cov(x2)[1, 2] / var(x2[, 2]), cov(x2)[1, 2] / var(x2[, 1])))
# Y2: polyserial with a constant x or an infinite x
x <- c(0.3,1.2,-0.5,2.2,0.8,1.9,-1.1,0.1,1.4,0.6); y <- c(1,2,1,3,2,3,1,1,2,2)
tr("Y2 const", polyserial(rep(1, 10), y))
x2i <- x; x2i[4] <- Inf
tr("Y2 Inf", polyserial(x2i, y))
x2m <- x; x2m[4] <- -Inf
tr("Y2 -Inf", polyserial(x2m, y))
tr("Y2 const ML", polyserial(rep(1, 10), y, ML = TRUE))
tr("Y2 const se", polyserial(rep(1, 10), y, std.err = TRUE))
# Y3: paired t_TOST where y is constant
xp <- c(1.1,1.3,1.2,0.9,1.5,1.4,1.0); yp <- c(1,1,1,1,1,1,1)
show <- function(label, r) if (!is.null(r)) { pr(paste(label, "TOST p"), r$TOST$p.value); pr(paste(label, "effsize"), unlist(r$effsize[2, c("estimate", "SE", "lower.ci", "upper.ci")])); cat(label, "smd label", rownames(r$effsize)[2], "\n") }
show("Y3 nct", tr("Y3 nct", t_TOST(xp, yp, paired = TRUE, eqb = 0.5)))
show("Y3 rm", tr("Y3 rm", t_TOST(xp, yp, paired = TRUE, eqb = 0.5, rm_correction = TRUE)))
show("Y3 rm SMD", tr("Y3 rm SMD", t_TOST(xp, yp, paired = TRUE, eqb = 0.5, rm_correction = TRUE, eqbound_type = "SMD")))
show("Y3 SMD", tr("Y3 SMD", t_TOST(xp, yp, paired = TRUE, eqb = 0.5, eqbound_type = "SMD")))
show("Y3 goulet", tr("Y3 goulet", t_TOST(xp, yp, paired = TRUE, eqb = 0.5, smd_ci = "goulet")))
show("Y3 t", tr("Y3 t", t_TOST(xp, yp, paired = TRUE, eqb = 0.5, smd_ci = "t")))
show("Y3 x const", tr("Y3 x const", t_TOST(yp, xp, paired = TRUE, eqb = 0.5)))
show("Y3 diff const", tr("Y3 diff const", t_TOST(xp, xp + 1, paired = TRUE, eqb = 0.5)))
show("Y3 log", tr("Y3 log", log_TOST(xp, yp, paired = TRUE, eqb = 1.25)))
# Y5: log_TOST with hypothesis "ME"
xl <- c(1.1,1.3,1.2,0.9,1.5,1.4,1.0); yl <- c(1.0,1.2,1.25,1.0,1.3,1.35,1.1)
r <- tr("Y5 ME", log_TOST(xl, yl, hypothesis = "ME", eqb = 1.05)); pr("Y5 ME TOST p", r$TOST$p.value)
# Y6: polychor of a table, ML
tab <- matrix(c(3,1,0, 1,2,1, 0,1,3), 3, byrow = TRUE)
pr("Y6 ML", polychor(tab, ML = TRUE)); pr("Y6 two-step", polychor(tab))
