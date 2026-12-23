# the second term's text of the warning, a pair fixed at a value, and a design of 3 levels in which one study has all
suppressPackageStartupMessages(library(metafor))
run <- function(lab, expr) {
  cat("\n##", lab, "\n")
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat("ERROR", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { cat("WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") })
  if (inherits(r, "rma.mv")) cat("ll", format(as.numeric(logLik(r)), digits = 12), "\ntau2", format(r$tau2, digits = 8), "\nrho", format(r$rho, digits = 8),
      "\ngamma2", format(r$gamma2, digits = 8), "\nphi", format(r$phi, digits = 8), "\nparms", r$parms, "\n")
  invisible(r)
}
i <- 0:23
d <- data.frame(y = c(.1,.35,.2,.6,.75,.7,-.2,.05,.4,.3,.2,.55,.5,.9,.65,-.1,.3,.1,.4,.35,.8,.15,.1,.25), v = rep(c(.02,.03,.04), 8),
  a = rep(c("a","b","c"), 8), o = rep(paste0("s", 0:7), each = 3), x = i %% 3)
d <- d[ifelse((i %/% 3) %% 2 == 1, i %% 3 != 0, i %% 3 != 2), ]
d$e <- seq_len(nrow(d))
run("second term", rma.mv(y, v, random = list(~ a | e, ~ a | o), struct = c("ID", "UN"), tau2 = .01, data = d))
run("second term, the pair given", rma.mv(y, v, random = list(~ a | e, ~ a | o), struct = c("ID", "UN"), tau2 = .01, phi = c(NA, 0, NA), data = d))
run("rho of a chain given back", rma.mv(y, v, random = ~ a | o, struct = "UN", rho = c(1, 0, 1), data = d))
