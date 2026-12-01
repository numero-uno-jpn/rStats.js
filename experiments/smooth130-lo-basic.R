# 1.30.0 experiment 18: loess in one predictor: every statistic (enp, s, one.delta, two.delta, trace.hat) and the fitted values for
# surface "interpolate" and "direct", statistics "approximate" and "exact", degrees 0-2, spans, families; predict with se
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
try_run <- function(expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste0("ERROR: ", conditionMessage(e))),
    warning = function(cond) { w <<- c(w, conditionMessage(cond)); invokeRestart("muffleWarning") })
  list(value = r, warnings = w)
}
lo <- function(formula, data, ...) {
  r <- try_run(loess(formula, data = data, ...))
  f <- r$value
  if (is.character(f)) return(r)
  list(fitted = num(fitted(f)), residuals = num(residuals(f)), enp = f$enp, s = f$s, one.delta = f$one.delta, two.delta = f$two.delta,
       trace.hat = f$trace.hat, n = f$n, pars = f$pars[c("span", "degree", "family", "surface", "statistics", "cell", "iterations", "trace.hat")],
       parametric = f$parametric, drop.square = f$drop.square, normalize = f$pars$normalize, weights = num(f$weights), warnings = r$warnings)
}
out <- list()
cd <- data.frame(u = cars[[1]], v = cars[[2]])
out$cars_inputs <- cd
out$cars_default <- lo(v ~ u, cd)
for (deg in 0:2) for (sf in c("interpolate", "direct")) for (st in c("approximate", "exact")) for (sp in c(0.3, 0.5, 0.75, 1, 1.5, 2)) {
  out[[sprintf("cars_d%d_%s_%s_s%g", deg, sf, st, sp)]] <- lo(v ~ u, cd, span = sp, degree = deg, control = loess.control(surface = sf, statistics = st))
}
out$cars_stat_none <- lo(v ~ u, cd, control = loess.control(statistics = "none"))
out$cars_trace_approx <- lo(v ~ u, cd, control = loess.control(trace.hat = "approximate"))
out$cars_sym <- lo(v ~ u, cd, family = "symmetric")
out$cars_sym_direct <- lo(v ~ u, cd, family = "symmetric", control = loess.control(surface = "direct"))
out$cars_sym_iter2 <- lo(v ~ u, cd, family = "symmetric", control = loess.control(iterations = 2))
out$cars_sym_iter10 <- lo(v ~ u, cd, family = "symmetric", control = loess.control(iterations = 10))
out$cars_sym_exact <- lo(v ~ u, cd, family = "symmetric", control = loess.control(statistics = "exact"))
out$cars_cell <- lapply(c(0.05, 0.1, 0.2, 0.5, 1), function(cl) lo(v ~ u, cd, control = loess.control(cell = cl)))
out$cars_enp_target <- lo(v ~ u, cd, enp.target = 4)
out$cars_enp_target6 <- lo(v ~ u, cd, enp.target = 6, degree = 1)
# a smooth n = 100 data set
set.seed(31)
n <- 100
x <- sort(runif(n, 0, 10)); y <- sin(x) + 0.3 * x + rnorm(n, sd = 0.4)
d100 <- data.frame(x = x, y = y)
out$d100_inputs <- d100
for (deg in 1:2) for (sf in c("interpolate", "direct")) for (sp in c(0.2, 0.4, 0.75)) {
  out[[sprintf("d100_d%d_%s_s%g", deg, sf, sp)]] <- lo(y ~ x, d100, span = sp, degree = deg, control = loess.control(surface = sf, statistics = "exact"))
  out[[sprintf("d100_d%d_%s_s%g_apx", deg, sf, sp)]] <- lo(y ~ x, d100, span = sp, degree = deg, control = loess.control(surface = sf))
}
# predict with se at a grid (inside and outside the range)
f1 <- loess(v ~ u, cd)
f2 <- loess(v ~ u, cd, control = loess.control(surface = "direct"))
g <- c(seq(3, 27, by = 1.5), 4, 25, 3.999999, 25.000001)
for (nm in c("interp", "direct")) {
  f <- if (nm == "interp") f1 else f2
  p <- predict(f, data.frame(u = g), se = TRUE)
  out[[paste0("pred_", nm)]] <- list(x = g, fit = num(p$fit), se = num(p$se.fit), residual.scale = p$residual.scale, df = p$df)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
