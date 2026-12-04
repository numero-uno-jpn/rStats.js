# 1.35.1 P2f: correlations of acf/ccf with na.pass whose ratio passes 1 in modulus (probe 2: ccf of
# c(1, NA, 3, NA, 5) and 1:5 at lag 0 is 1, where the covariance over the pairs divided by the variances over each
# series' own values is 1.1547) (public calls only)
show <- function(label, expr) {
  r <- tryCatch(paste(format(expr, digits = 15), collapse = " "), error = function(e) paste("error:", conditionMessage(e)))
  cat(label, ":", r, "\n")
}
w <- c(1, NA, 3, NA, 5)
show("ccf(w, 1:5)", ccf(w, 1:5, na.action = na.pass, plot = FALSE)$acf)
show("ccf(w, -(1:5))", ccf(w, -(1:5), na.action = na.pass, plot = FALSE)$acf)
show("ccf(w, 1:5) covariance", ccf(w, 1:5, na.action = na.pass, type = "covariance", plot = FALSE)$acf)
v <- c(1, NA, 1, 10, NA, 10, 1, 2)
show("acf(v)", acf(v, na.action = na.pass, plot = FALSE)$acf)
show("acf(v) covariance", acf(v, na.action = na.pass, type = "covariance", plot = FALSE)$acf)
show("pacf(v)", pacf(v, na.action = na.pass, plot = FALSE)$acf)
show("ccf(v, 8:1)", ccf(v, 8:1, na.action = na.pass, plot = FALSE)$acf)
show("ccf(v, 8:1) covariance", ccf(v, 8:1, na.action = na.pass, type = "covariance", plot = FALSE)$acf)
