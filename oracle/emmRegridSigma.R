# oracle-platform: amd64
# emmeans' bias adjustment with regrid and sigma, for test/fixtures/emmRegridSigma.json (1.48.0 A1, W3 plot-2 #71; the
# experiment experiments/w148/a1/10-emm-regrid-sigma.R): a poisson glm and a clm on the same designed data, emmeans with
# regrid and bias.adjust, with and without sigma, summarised on the response scale, their warnings; and regrid()
# afterwards. test/emmRegridSigma.test.ts checks rStats.js against them (D1560: R adjusts twice with regrid "log").
suppressPackageStartupMessages({ library(emmeans); library(ordinal); library(jsonlite) })
cap <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(value = v, warnings = w)
}
g <- function(v) sprintf("%.17g", v)
set.seed(3)
d <- data.frame(A = factor(rep(c("a1", "a2", "a3"), 10)), x = rep(1:10, each = 3))
d$y <- rpois(30, exp(0.5 + 0.1 * d$x + as.numeric(d$A) / 5))
d$ord <- factor(c("lo", "mid", "hi")[1 + (d$y %% 3)], levels = c("lo", "mid", "hi"))
fp <- glm(y ~ A + x, family = poisson, data = d)
fo <- clm(ord ~ A + x, data = d)
sm <- function(e) { s <- as.data.frame(summary(e, type = "response")); g(s[[2]]) }
out <- list(
  pois_regrid_log = cap(sm(emmeans(fp, "A", regrid = "log", bias.adjust = TRUE))),
  pois_regrid_log_sigma = cap(sm(emmeans(fp, "A", regrid = "log", bias.adjust = TRUE, sigma = 1.5))),
  pois_sigma_only = cap(sm(emmeans(fp, "A", bias.adjust = TRUE, sigma = 1.5))),
  pois_regrid_after = cap(sm(regrid(emmeans(fp, "A", sigma = 1.5), transform = "log", bias.adjust = TRUE))),
  pois_regrid_after_sigma = cap(sm(regrid(emmeans(fp, "A"), transform = "log", bias.adjust = TRUE, sigma = 1.5))),
  clm_latent_regrid = cap(sm(emmeans(fo, "A", mode = "latent", regrid = "cloglog", bias.adjust = TRUE))),
  clm_latent_regrid_sigma = cap(sm(emmeans(fo, "A", mode = "latent", regrid = "cloglog", bias.adjust = TRUE, sigma = 1.5))),
  clm_regrid_sigma = cap(sm(emmeans(fo, "A", regrid = "cloglog", bias.adjust = TRUE, sigma = 1.5)))
)
out$data <- list(A = as.character(d$A), x = d$x, y = d$y, ord = as.character(d$ord))
writeLines(toJSON(out, auto_unbox = TRUE, digits = NA), file.path("/out", "emmRegridSigma.json"))
