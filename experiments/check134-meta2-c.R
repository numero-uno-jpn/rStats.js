# check134-meta2-c.R (1.34.0, g; log experiments/check134-meta2-log.md): check134-meta2-b gave no glm warning from
# rma.glmm. Does R's glm itself warn on the models of those data (the equal-effects and the saturated logistic and
# Poisson models with a fixed effect per study), so that rma.glmm's silence is its own? And rma.glmm on data whose
# equal-effects model fits probabilities of 0 (no events anywhere but one study), and with very large counts.
# Only the output of exported functions is looked at.
library(jsonlite)
suppressPackageStartupMessages({ library(metafor) })
out <- list(R = R.version.string, metafor = as.character(packageVersion("metafor")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) { w <<- c(w, paste0("MESSAGE: ", conditionMessage(c))); invokeRestart("muffleMessage") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(w)
  r
}
# orZero of check134-meta2-b: two rows per table (group 1, group 2)
ai <- c(0, 6, 3, 10, 2); bi <- c(50, 44, 27, 50, 18); ci <- c(5, 8, 1, 15, 4); di <- c(45, 32, 29, 45, 16)
long <- data.frame(ev = c(rbind(ai, ci)), nev = c(rbind(bi, di)), study = factor(rep(1:5, each = 2)), grp = rep(c(1, 0), 5))
xi <- c(0, 5, 10, 3, 8); ni <- c(20, 30, 40, 25, 35)
ti <- c(100, 300, 400, 250, 350)
out$glm <- list(
  or_ee = grab(as.vector(coef(glm(cbind(ev, nev) ~ 0 + study + grp, binomial, data = long)))),
  or_sat = grab(as.vector(coef(glm(cbind(ev, nev) ~ 0 + study + study:grp, binomial, data = long)))),
  plo_sat = grab(as.vector(coef(glm(cbind(xi, ni - xi) ~ 0 + factor(1:5), binomial)))),
  irln_sat = grab(as.vector(coef(glm(xi ~ 0 + factor(1:5) + offset(log(ti)), poisson)))))
out$rma <- list(
  plo_mostly_zero = grab({ r <- rma.glmm(measure = "PLO", xi = c(0, 0, 0, 1, 0), ni = c(20, 30, 40, 25, 35)); list(beta = as.vector(r$beta), tau2 = r$tau2) }),
  plo_mostly_zero_ee = grab({ r <- rma.glmm(measure = "PLO", xi = c(0, 0, 0, 1, 0), ni = c(20, 30, 40, 25, 35), method = "EE"); list(beta = as.vector(r$beta), tau2 = r$tau2) }),
  plo_large = grab({ r <- rma.glmm(measure = "PLO", xi = c(1, 2, 0, 3, 1), ni = c(1e6, 2e6, 3e6, 1e6, 5e6)); list(beta = as.vector(r$beta), tau2 = r$tau2) }),
  or_one_sided = grab({ r <- rma.glmm(measure = "OR", ai = c(0, 0, 0, 2), bi = c(20, 30, 25, 18), ci = c(3, 5, 4, 6), di = c(17, 25, 21, 14)); list(beta = as.vector(r$beta), tau2 = r$tau2) }))
writeLines(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "null", pretty = TRUE), "experiments/check134-meta2-c.json")
