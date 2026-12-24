# P1: a cell g:h whose rows all have weight 0. Which coefficients do clm, clmm and polr keep? Public calls only.
suppressPackageStartupMessages({library(ordinal); library(MASS)})
d <- expand.grid(k = 1:20, g = c("a", "b", "c"), h = c("u", "v"))
d$s <- factor(d$k %% 8)
d$y <- factor(c("1", "2", "3")[1 + (d$k * 7 + as.integer(d$g) * 3 + as.integer(d$h) * 5 + (d$k %/% 3)) %% 3])
d$w <- ifelse(d$g == "b" & d$h == "v", 0, 1)
show <- function(name, e) {
  f <- tryCatch(withCallingHandlers(e, warning = function(w) { cat(name, "warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") },
    message = function(m) { cat(name, "message:", conditionMessage(m)); invokeRestart("muffleMessage") }), error = function(m) { cat(name, "error:", conditionMessage(m), "\n"); NULL })
  if (!is.null(f)) { cat(name, "logLik", format(as.numeric(logLik(f)), digits = 15), "\n"); print(coef(f), digits = 10); print(tryCatch(sqrt(diag(vcov(f))), error = function(m) conditionMessage(m))) }
}
show("clm", clm(y ~ g * h, data = d, weights = w))
show("clmm", clmm(y ~ g * h + (1 | s), data = d, weights = w))
show("polr", polr(y ~ g * h, data = d, weights = w, Hess = TRUE))
