# fuzz1351-tests-Ctdroc case 381 (plotAUCcurve, 5 subjects, smallN alone): R stops with "missing values and NaN's not
# allowed if 'na.rm' is FALSE". Black-box: the fit, its confint, and the plot alone.
# Run: cat experiments/check1351-ctd-probe1.R | Rscript --vanilla -
suppressPackageStartupMessages({ library(survival); library(timeROC) })
show <- function(label, expr) {
  v <- tryCatch(expr, error = function(e) paste("error:", conditionMessage(e)))
  cat(label, ":", format(unlist(v), digits = 10), "\n")
}
T <- c(4.183, 3.834, 4.244, 8.23, 27.419); delta <- c(1, 0, 0, 1, 1); marker <- c(-1.59, -1.12, -1.56, -1.51, -0.81)
x <- timeROC(T = T, delta = delta, marker = marker, cause = 1, times = c(4.2, 4.24, 7.43), iid = TRUE)
show("AUC", x$AUC)
show("sd", x$inference$vect_sd_1)
show("confint CI", confint(x)$CI_AUC)
show("confint CB", confint(x)$CB_AUC)
show("confint C.alpha", confint(x)$C.alpha)
grDevices::pdf(NULL)
show("plotAUCcurve", { plotAUCcurve(x, conf.int = TRUE, conf.band = TRUE); "ok" })
show("plotAUCcurve conf.int only", { plotAUCcurve(x, conf.int = TRUE); "ok" })
show("plotAUCcurve plain", { plotAUCcurve(x); "ok" })
invisible(grDevices::dev.off())
