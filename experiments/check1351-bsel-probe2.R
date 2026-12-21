# 1.35.1 P3 (tests group B, model selection): scale in drop1/add1 of gaussian and Gamma glm fits and of lm with a test
# (experiments/check1351-bsel-log.md). Black-box probes. Run: Rscript --vanilla - < experiments/check1351-bsel-probe2.R
suppressPackageStartupMessages({ library(jsonlite) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  if (is.data.frame(v)) v <- c(list(rows = rownames(v)), as.list(v))
  list(value = v, warnings = I(w))
}
d <- data.frame(
  cnt = c(2, 5, 1, 7, 4, 3, 6, 9, 2, 5, 8, 6, 1, 3, 7, 10),
  x1 = c(0.3, 1.2, -0.5, 2.1, 0.8, -0.2, 1.5, 2.4, -1.1, 0.9, 1.7, 1.1, -0.7, 0.1, 1.9, 2.6),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6, 0.3, 1.6, -0.9, 0.5),
  x3 = c(-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4, -1.2, 0.6, 0.4, -0.2))
out <- list()
fg <- glm(cnt ~ x1 + x2, gaussian, d)
fG <- glm(cnt ~ x1 + x2, Gamma, d)
fl <- lm(cnt ~ x1 + x2, d)
out$dev <- c(deviance(fg), deviance(glm(cnt ~ x2, gaussian, d)), deviance(glm(cnt ~ x1, gaussian, d)), fg$aic,
  deviance(fG), deviance(glm(cnt ~ x2, Gamma, d)), deviance(glm(cnt ~ x1, Gamma, d)), fG$aic, summary(fG)$dispersion)
for (s in c(0, 2)) for (tst in c("none", "Chisq")) {
  out[[sprintf("drop_g_%g_%s", s, tst)]] <- rec(drop1(fg, scale = s, test = tst))
  out[[sprintf("drop_G_%g_%s", s, tst)]] <- rec(drop1(fG, scale = s, test = tst))
  out[[sprintf("drop_l_%g_%s", s, tst)]] <- rec(drop1(fl, scale = s, test = tst))
  out[[sprintf("add_G_%g_%s", s, tst)]] <- rec(add1(glm(cnt ~ x1, Gamma, d), ~ x1 + x2 + x3, scale = s, test = tst))
}
out$step_G2 <- rec(step(glm(cnt ~ x1 + x2 + x3, Gamma, d), scale = 2, trace = 0)$anova)
out$step_G0 <- rec(step(glm(cnt ~ x1 + x2 + x3, Gamma, d), trace = 0)$anova)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
