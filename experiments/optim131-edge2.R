# 1.31.0 edge cases, continued (2026-12-01, session 52): constrOptim on a scaled box, with and without parscale
library(jsonlite)
out <- list()
tr <- function(expr) tryCatch(expr, error = function(e) list(error = conditionMessage(e)), warning = function(w) list(warning = conditionMessage(w)))
for (c in c(1, 1e8, 1e-8, 1e100, 1e-100)) for (m in c("Nelder-Mead", "BFGS")) {
  f <- function(x) ((x[1] - 0.5 * c) / c)^2 + ((x[2] - 3 * c) / c)^2
  g <- function(x) c(2 * (x[1] - 0.5 * c) / c^2, 2 * (x[2] - 3 * c) / c^2)
  ui <- rbind(c(1, 0), c(-1, 0), c(0, 1), c(0, -1)); ci <- c(0, -2 * c, 0, -2 * c)
  k <- paste0(m, "_c", c)
  out$plain[[k]] <- tr({ r <- constrOptim(c(c, c), f, if (m == "BFGS") g else NULL, ui, ci, method = m); list(par = r$par / c, conv = r$convergence, outer = r$outer.iterations) })
  out$ps[[k]] <- tr({ r <- constrOptim(c(c, c), f, if (m == "BFGS") g else NULL, ui, ci, method = m, control = list(parscale = c(c, c))); list(par = r$par / c, conv = r$convergence, outer = r$outer.iterations) })
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), na = "string"), "\n")
