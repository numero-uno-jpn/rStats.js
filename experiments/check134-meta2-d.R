# check134-meta2-d.R (1.34.0, g; log experiments/check134-meta2-log.md): check134-meta2-c's saturated models with the
# convergence settings of rStats.js's inner glm fits in rmaGlmm (epsilon 1e-12, maxit 200): does R's glm then warn
# as rStats.js's does? Only the output of exported functions is looked at.
library(jsonlite)
out <- list(R = R.version.string)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(w)
  r
}
ai <- c(0, 6, 3, 10, 2); bi <- c(50, 44, 27, 50, 18); ci <- c(5, 8, 1, 15, 4); di <- c(45, 32, 29, 45, 16)
long <- data.frame(ev = c(rbind(ai, ci)), nev = c(rbind(bi, di)), study = factor(rep(1:5, each = 2)), grp = rep(c(1, 0), 5))
xi <- c(0, 5, 10, 3, 8); ni <- c(20, 30, 40, 25, 35); ti <- c(100, 300, 400, 250, 350)
ctl <- glm.control(epsilon = 1e-12, maxit = 200)
out$glm <- list(
  or_sat = grab(as.vector(coef(glm(cbind(ev, nev) ~ 0 + study + study:grp, binomial, data = long, control = ctl)))),
  plo_sat = grab(as.vector(coef(glm(cbind(xi, ni - xi) ~ 0 + factor(1:5), binomial, control = ctl)))),
  irln_sat = grab(as.vector(coef(glm(xi ~ 0 + factor(1:5) + offset(log(ti)), poisson, control = ctl)))))
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = TRUE), "experiments/check134-meta2-d.json")
