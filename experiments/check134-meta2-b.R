# check134-meta2-b.R (1.34.0, briefs/check-2026-12.ja.md "追加: 組 B・meta・C2", g; log experiments/check134-meta2-log.md):
# the warnings of metafor's rma.glmm when its glm fits warn (tables with a zero cell or all events, single groups with
# 0 or n events), all of them in order (not made unique), with the estimates to see that the fits are the same.
# Only the output of exported functions is looked at.
library(jsonlite)
suppressPackageStartupMessages({ library(metafor) })
out <- list(R = R.version.string, metafor = as.character(packageVersion("metafor")), lme4 = as.character(packageVersion("lme4")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) { w <<- c(w, paste0("MESSAGE: ", conditionMessage(c))); invokeRestart("muffleMessage") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(w)
  r
}
cases <- list(
  orZero = list(measure = "OR", ai = c(0, 6, 3, 10, 2), bi = c(50, 44, 27, 50, 18), ci = c(5, 8, 1, 15, 4), di = c(45, 32, 29, 45, 16)),
  orZero2 = list(measure = "OR", ai = c(0, 6, 3, 10, 0), bi = c(50, 44, 27, 50, 20), ci = c(5, 8, 0, 15, 4), di = c(45, 32, 30, 45, 16)),
  orAll = list(measure = "OR", ai = c(50, 6, 3, 10, 2), bi = c(0, 44, 27, 50, 18), ci = c(45, 8, 1, 15, 4), di = c(5, 32, 29, 45, 16)),
  ploZero = list(measure = "PLO", xi = c(0, 5, 10, 3, 8), ni = c(20, 30, 40, 25, 35)),
  ploAll = list(measure = "PLO", xi = c(20, 5, 10, 3, 8), ni = c(20, 30, 40, 25, 35)),
  irlnZero = list(measure = "IRLN", xi = c(0, 5, 10, 3, 8), ti = c(100, 300, 400, 250, 350)),
  irrZero = list(measure = "IRR", x1i = c(0, 5, 10, 3, 8), t1i = c(100, 300, 400, 250, 350), x2i = c(4, 7, 12, 0, 9), t2i = c(100, 300, 400, 250, 350)),
  orPlain = list(measure = "OR", ai = c(4, 6, 3, 10, 2), bi = c(46, 44, 27, 50, 18), ci = c(5, 8, 1, 15, 4), di = c(45, 32, 29, 45, 16)))
fits <- list()
for (nm in names(cases)) {
  o <- cases[[nm]]
  models <- if (o$measure %in% c("PLO", "IRLN")) "UM.FS" else c("UM.FS", "UM.RS", "CM.AL", "CM.EL")
  for (model in models) for (method in c("ML", "EE")) {
    fits[[paste(nm, model, method)]] <- grab({
      r <- if (o$measure == "OR") rma.glmm(measure = "OR", ai = o$ai, bi = o$bi, ci = o$ci, di = o$di, model = model, method = method)
        else if (o$measure == "IRR") rma.glmm(measure = "IRR", x1i = o$x1i, t1i = o$t1i, x2i = o$x2i, t2i = o$t2i, model = model, method = method)
        else if (o$measure == "PLO") rma.glmm(measure = "PLO", xi = o$xi, ni = o$ni, method = method)
        else rma.glmm(measure = "IRLN", xi = o$xi, ti = o$ti, method = method)
      list(beta = as.vector(r$beta), tau2 = r$tau2, QE.Wld = r$QE.Wld, QE.LRT = r$QE.LRT)
    })
  }
}
out$fits <- fits
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = TRUE), "experiments/check134-meta2-b.json")
