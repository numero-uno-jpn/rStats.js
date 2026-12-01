# check134-C2-rma.R: which warnings metafor gives in confint and predict of rma.uni fits and in profile, confint and
# predict of rma.mv fits (1.34.0, group C2), and emmprep: ordinary data, homogeneous data (tau^2 = 0, the Q-profile
# bounds both 0), two and three studies, very heterogeneous data, the profile-likelihood interval, a moderator,
# predtype "riley" with few studies; rma.mv with a nested and an unstructured model (rho near its bounds).
# Output: JSON on stdout. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(metafor); library(emmeans) })
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) invokeRestart("muffleMessage")),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(w)
  r
}
res <- list(R = R.version.string)
yi <- c(0.1, 0.4, -0.2, 0.5, 0.3, 0.25); vi <- c(0.01, 0.04, 0.0225, 0.09, 0.0484, 0.0144)
yh <- c(0.1, 0.11, 0.09, 0.1, 0.105, 0.095)
yx <- c(-2, 3, 0.1, 5, -4, 1)
cases <- list(ordinary = list(yi, vi), homogeneous = list(yh, vi), heterogeneous = list(yx, vi), k2 = list(yi[1:2], vi[1:2]),
              k3 = list(yi[1:3], vi[1:3]), k2h = list(c(0.1, 0.1), c(0.01, 0.02)))
for (nm in names(cases)) {
  y <- cases[[nm]][[1]]; v <- cases[[nm]][[2]]
  fit <- suppressWarnings(rma(y, v))
  res[[paste0(nm, "_fit")]] <- grab(rma(y, v))
  res[[paste0(nm, "_confint")]] <- grab(confint(fit))
  res[[paste0(nm, "_confint_pl")]] <- grab(confint(fit, type = "PL"))
  res[[paste0(nm, "_predict")]] <- grab(predict(fit))
  res[[paste0(nm, "_predict_riley")]] <- grab(predict(fit, predtype = "Riley"))
  res[[paste0(nm, "_emmprep")]] <- grab(emmeans(emmprep(fit), ~ 1))
}
x <- c(1, 2, 3, 4, 5, 6)
fm <- rma(yi, vi, mods = ~ x)
res$mods_confint <- grab(confint(fm))
res$mods_predict <- grab(predict(fm, newmods = c(0, 10)))
res$mods_predict_riley <- grab(predict(fm, newmods = 3, predtype = "Riley"))
res$mods_emmprep <- grab(emmeans(emmprep(fm), ~ x))
ffe <- rma(yi, vi, method = "FE")
res$fe_confint <- grab(confint(ffe))
res$fe_predict <- grab(predict(ffe))
k <- dat.konstantopoulos2011
f <- rma.mv(yi, vi, random = ~ 1 | district/school, data = k)
res$mv_predict <- grab(predict(f))
res$mv_confint <- grab(confint(f))
res$mv_profile <- grab(profile(f, sigma2 = 1, plot = FALSE, progbar = FALSE))
b <- dat.berkey1998
V <- bldiag(lapply(split(b[, c("v1i", "v2i")], b$trial), as.matrix))
g <- rma.mv(yi, V, mods = ~ outcome - 1, random = ~ outcome | trial, struct = "UN", data = b)
res$un_predict <- grab(predict(g, newmods = diag(2)))
res$un_confint_tau <- grab(confint(g, tau2 = 1))
res$un_confint_rho <- grab(confint(g, rho = 1))
res$un_profile_rho <- grab(profile(g, rho = 1, plot = FALSE, progbar = FALSE))
res$un_profile_tau <- grab(profile(g, tau2 = 2, plot = FALSE, progbar = FALSE))
cat(toJSON(res, auto_unbox = TRUE, digits = NA, null = "null", force = TRUE))
