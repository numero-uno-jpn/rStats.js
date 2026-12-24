library(metafor)
x <- 0:11; y <- c(.1,.3,.2,.5,.4,.6,.8,.7,.9,1.1,1,1.2); all <- rep(1, 12); V <- rep(.03, 12)
show <- function(st, ix, ...) {
  r <- tryCatch(rma.mv(y[ix], V, random = ~ x | all, struct = st, data = data.frame(x = x[ix], all = all), ...), error = function(e) e, warning = function(w) w)
  if (inherits(r, "condition")) cat(st, "|", conditionMessage(r), "\n") else cat(st, "ll", format(as.numeric(logLik(r)), digits = 10), "tau2", r$tau2, "rho", r$rho, "b", r$b[1], "se", r$se, "\n")
}
for (st in c("SPEXP", "SPGAU", "SPLIN", "SPSPH")) { show(st, 1:12); show(st, 12:1); show(st, 1:12, control = list(optimizer = "Nelder-Mead", maxit = 5000)) }
