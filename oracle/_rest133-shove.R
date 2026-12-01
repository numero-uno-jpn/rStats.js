# 1.33.0 experiment (implementation time): how bs/ns move ("shove") interior knots that equal a boundary knot. Designed
# probes: data whose type-7 quantile knots fall on a boundary, with the gap to the next knot varied; the knots R uses
# are read from the "knots" attribute, the unshoved ones from quantile() of the same probabilities. Output only.
suppressPackageStartupMessages(library(jsonlite))
suppressPackageStartupMessages(library(splines))
probe <- function(kind, x, df, intercept = FALSE) {
  w <- character()
  b <- withCallingHandlers(if (kind == "b") bs(x, df = df, intercept = intercept) else ns(x, df = df, intercept = intercept), warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  nk <- if (kind == "b") df - 3 - intercept else df - 1 - intercept
  p <- seq_len(nk) / (nk + 1)
  list(knots = as.vector(attr(b, "knots")), quant = as.vector(quantile(x, p, names = FALSE)), boundary = as.vector(attr(b, "Boundary.knots")), warnings = w)
}
out <- list()
for (g in c(1, 2, 5, 10, 100)) {
  out[[paste0("left_gap", g)]] <- probe("b", c(0, 0, 0, 0, g, g + 1, g + 2, g + 3), 5)
  out[[paste0("right_gap", g)]] <- probe("b", -c(0, 0, 0, 0, g, g + 1, g + 2, g + 3), 5)
}
out$both <- probe("b", c(0, 0, 0, 0, 1, 2, 3, 3, 3, 3), 6)
out$two_left <- probe("b", c(0, 0, 0, 0, 0, 0, 0, 4, 6, 9), 6)
out$ns_left <- probe("n", c(0, 0, 0, 0, 2, 3, 5, 8), 3)
out$ns_right <- probe("n", c(1, 2, 4, 7, 9, 9, 9, 9), 3)
out$intercept <- probe("b", c(0, 0, 0, 0, 3, 4, 7, 8), 6, TRUE)
out$given_knots <- tryCatch({ w <- character(); b <- withCallingHandlers(bs(1:10, knots = c(1, 5)), warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") }); list(knots = as.vector(attr(b, "knots")), warnings = w) }, error = function(e) conditionMessage(e))
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
