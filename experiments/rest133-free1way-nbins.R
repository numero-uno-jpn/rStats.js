# free1way's nbins and MPL_Jeffreys (designed probes, 2026-12-01, session 52): (1) the bins nbins makes, from its table:
# distinct values 1..20 and a skewed set exp(1:20 / 4) (equal widths and equal counts give different bins), ties, and
# nbins 1 to 25; (2) MPL_Jeffreys on two small data sets: coef, logLik, vcov, the value, with the unpenalised fit
library(jsonlite)
tab <- function(fit) { t <- fit$table; list(dim = dim(t), counts = as.vector(t), bins = dimnames(t)[[1]]) }
g <- factor(rep(c("a", "b"), 10))
out <- list()
for (nm in c("lin", "skew", "ties")) {
  v <- switch(nm, lin = 1:20, skew = exp((1:20) / 4), ties = c(1, 1, 1, 2, 2, 3, 3, 3, 3, 4, 5, 5, 6, 7, 7, 7, 8, 9, 9, 10))
  for (nb in c(1, 2, 3, 4, 5, 7, 19, 25)) {
    f <- tryCatch(free1way(v ~ g, data = data.frame(v = v, g = g), nbins = nb), error = function(e) conditionMessage(e))
    out[[nm]][[paste0("nb", nb)]] <- if (is.character(f)) list(error = f) else c(tab(f), list(coef = unname(coef(f))))
  }
  out[[nm]]$v <- v
}
x <- c(1.1, 2.3, 2.9, 3.4, 4.8, 5.2, 6.7, 7.1); y <- c(2.2, 3.8, 5.9, 6.4, 8.0, 8.8, 9.5)
d2 <- data.frame(v = c(x, y), g = factor(rep(c("x", "y"), c(8, 7))))
d3 <- data.frame(v = c(3, 5, 1, 8, 7, 2, 9, 4, 6, 12, 10, 11, 15, 13, 14), g = factor(rep(c("a", "b", "c"), each = 5)))
ds <- list(d2 = d2, d3 = d3)
for (nm in names(ds)) {
  d <- ds[[nm]]
  for (J in list(FALSE, TRUE, 2, 0.5)) {
    f <- tryCatch(free1way(v ~ g, data = d, MPL_Jeffreys = J), error = function(e) conditionMessage(e))
    out[[nm]][[paste0("J", J)]] <- if (is.character(f)) list(error = f) else list(coef = unname(coef(f)), logLik = as.numeric(logLik(f)), vcov = as.vector(vcov(f)), value = f$value,
      MPL = f$MPL_Jeffreys, par = unname(f$par), hessian = as.vector(f$hessian))
  }
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(15)), "\n")
