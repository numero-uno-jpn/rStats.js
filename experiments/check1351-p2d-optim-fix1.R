# 1.35.1 P2d: the regression cases of optim's fixes (public calls): L-BFGS-B's message where its line search fails (a
# gradient of the wrong sign), and Brent's warnings of optimize where fn / fnscale is not finite
show <- function(lab, expr) {
  w <- character(0)
  r <- withCallingHandlers(expr, warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  cat(lab, ": par", sprintf("%.17g", r$par), "value", sprintf("%.17g", r$value), "counts", r$counts, "conv", r$convergence,
    "message", if (is.null(r$message)) "NULL" else r$message, "| warnings:", paste(w, collapse = " / "), "\n")
}
show("lbfgsb wrong gr", optim(c(1, 2), function(x) x[1] * x[1] + x[2] * x[2], function(x) -2 * x, method = "L-BFGS-B"))
show("brent fnscale 0", optim(0.3, function(x) (x - 0.2) * (x - 0.2) + 1, method = "Brent", lower = 0, upper = 1, control = list(fnscale = 0)))
show("brent fnscale -1 Inf", optim(0.3, function(x) if (x > 0.5) Inf else x, method = "Brent", lower = 0, upper = 1, control = list(fnscale = -1)))
show("lbfgsb gr const", optim(c(1, 2), function(x) x[1] * x[1] + x[2] * x[2], function(x) c(1, 1), method = "L-BFGS-B"))
show("lbfgsb gr 2x+100", optim(c(1, 2), function(x) x[1] * x[1] + x[2] * x[2], function(x) 2 * x + 100, method = "L-BFGS-B"))
show("lbfgsb step", optim(c(0.3, 0.7), function(x) floor(1000 * (x[1] * x[1] + x[2] * x[2])), method = "L-BFGS-B"))
