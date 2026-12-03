# 1.35.0 mixfix, experiment slope1 (NEW-emmixed-4): lmer(y ~ B + (1 + B | S)) where B's second level occurs in one
# group only (case 595 of fuzz135-emmixed, written in). The outside reader's answer (experiments/emmixed135-chatgpt-
# answer.md, item 6): the random-effects columns are kept, theta has 3 elements, the diagonal ones bounded below by 0,
# the start is 1 on the diagonal and 0 off it, and a fit on the boundary is a singular fit, not a failure. Here: REML
# and ML fits with the default control and the tighter one of the fuzz experiment, and REML fits started at other
# values of the slope's element (the criterion's flatness in it), with lmerTest's summary. Public calls only.
suppressPackageStartupMessages({ library(jsonlite); library(lme4); library(lmerTest) })
num <- function(v) { v <- as.vector(v); I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v))))) }
run <- function(expr) { w <- character(0); m <- character(0); r <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))), warning = function(w0) { w <<- c(w, conditionMessage(w0)); invokeRestart("muffleWarning") }, message = function(m0) { m <<- c(m, sub("\n$", "", conditionMessage(m0))); invokeRestart("muffleMessage") }); c(r, list(warnings = I(unique(w)), messages = I(unique(m)))) }
TIGHT <- lmerControl(optimizer = "nloptwrap", optCtrl = list(xtol_abs = 1e-12, ftol_abs = 1e-14, xtol_rel = 1e-12, ftol_rel = 1e-15, maxeval = 1e5))
D <- data.frame(y = c(6.987, 5.768, 5.837, 5.351, 6.394, 6.577, 5.379, 6.836, 7.228, 4.896, 4.498, 5.947, 5.765, 5.421, 7.172, 7.683, 6.075, 3.779), B = c("b2", "b2", "b2", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1"), S = c("s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s01", "s02", "s02", "s02", "s02", "s02", "s02", "s02", "s03", "s03"), stringsAsFactors = TRUE)
fm <- y ~ B + (1 + B | S)
info <- function(f) {
  ct <- coef(summary(f))
  list(theta = num(getME(f, "theta")), REMLcrit = num(REMLcrit(f)), deviance = num(deviance(f, REML = FALSE)), fixef = num(fixef(f)),
    se = num(ct[, "Std. Error"]), df = num(ct[, "df"]), singular = isSingular(f), sigma = num(sigma(f)))
}
out <- list(R = R.version.string, arch = R.version$arch, lme4 = as.character(packageVersion("lme4")), lmerTest = as.character(packageVersion("lmerTest")))
out$remlDefault <- run(info(lmerTest::lmer(fm, data = D, REML = TRUE)))
out$remlTight <- run(info(lmerTest::lmer(fm, data = D, REML = TRUE, control = TIGHT)))
out$mlDefault <- run(info(lmerTest::lmer(fm, data = D, REML = FALSE)))
out$mlTight <- run(info(lmerTest::lmer(fm, data = D, REML = FALSE, control = TIGHT)))
for (s3 in c(0.5, 2)) out[[paste0("remlStart", s3)]] <- run(info(lmerTest::lmer(fm, data = D, REML = TRUE, control = TIGHT, start = c(1, 0, s3))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null"))
