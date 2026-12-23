# metafor: UN with a pair of levels that never occurs together; GEN with a pair of columns never both non-zero
suppressPackageStartupMessages(library(metafor))
run <- function(lab, expr) {
  cat("\n##", lab, "\n")
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat("ERROR", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { cat("WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") },
    message = function(m) { cat("MESSAGE", conditionMessage(m), "\n"); invokeRestart("muffleMessage") })
  if (inherits(r, "rma.mv")) {
    cat("ll", format(as.numeric(logLik(r)), digits = 12), "\ntau2", format(r$tau2, digits = 8), "\nrho", format(r$rho, digits = 8),
      "\ngamma2", format(r$gamma2, digits = 8), "\nphi", format(r$phi, digits = 8), "\nbeta", format(as.numeric(r$beta), digits = 8), "\nse", format(r$se, digits = 8), "\n")
    str(r$vc.fix)
    cat("parms", r$parms, "\n")
  }
  invisible(r)
}
y <- c(.1,.35,.2,.6,.75,.7,-.2,.05,.4,.3,.2,.55,.5,.9,.65,-.1,.3,.1,.4,.35,.8,.15,.1,.25)
v <- rep(c(.02,.03,.04), 8); a <- rep(c("a","b","c"), 8); o <- rep(paste0("s", 0:7), each = 3)
full <- data.frame(y, v, a, o)
f <- run("complete, singular", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", data = full))
run("its rho given back", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = f$rho, data = full))
run("rounded to 4", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = round(f$rho, 4), data = full))
run("rounded to 2", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = round(f$rho, 2), data = full))
run("impossible .9 .9 -.9", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = c(.9, .9, -.9), data = full))
i <- 0:23; keep <- ifelse((i %/% 3) %% 2 == 1, i %% 3 != 0, i %% 3 != 2)
ch <- full[keep, ]
g <- run("chain", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", data = ch))
print(g)
run("chain .9 NA .9", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = c(.9, NA, .9), data = ch))
run("chain .9 .8 .9", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = c(.9, .8, .9), data = ch))
run("chain .9 0 .9", rma.mv(y, v, mods = ~ a, random = ~ a | o, struct = "UN", rho = c(.9, 0, .9), data = ch))
run("chain confint rho 1", print(confint(g, rho = 1)))
run("chain confint rho 2", print(confint(g, rho = 2)))
run("chain profile rho 1", { p <- profile(g, rho = 1, xlim = c(-.9, 1), steps = 5, plot = FALSE, progbar = FALSE); print(cbind(p$rho, p$ll)) })
two <- full; two$b <- ifelse(i %/% 3 < 4, a, c(a = "d", b = "e", c = "f")[a]); two <- two[two$b %in% c("a", "b", "d", "e"), ]
run("two groups of levels", rma.mv(y, v, mods = ~ b, random = ~ b | o, struct = "UN", data = two))
one <- full[i %% 3 == (i %/% 3) %% 3, ]
run("no pair at all", rma.mv(y, v, random = ~ a | o, struct = "UN", data = one))
gd <- full; gd$t <- ifelse(i %/% 3 < 4, i %% 3, 0); gd$z <- ifelse(i %/% 3 < 4, 0, c(.3, 1.2, 2)[i %% 3 + 1])
run("GEN, t and z never both non-zero", rma.mv(y, v, random = ~ t + z | o, struct = "GEN", data = gd))
