# 1.28.0 experiment 2: how williamsTest's critical values depend on the df, the dose order i and n0/ni: does the aov
# method take the residual df of a model with a covariate; the largest number of doses; small and large df (log 2)
suppressPackageStartupMessages({ library(PMCMRplus); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
  if (is.list(r) && length(ws)) r$warnings <- ws
  r }
cv <- function(f) list(crit = as.vector(f$crit.value), stat = as.vector(f$statistic), df = unname(f$parameter))
set.seed(1)
mk <- function(m, n0, n) { g <- factor(rep(0:m, c(n0, rep(n, m)))); list(x = rnorm(length(g)) + as.numeric(g) / 3, g = g) }
d <- mk(3, 4, 4)
out$base <- try1(cv(williamsTest(d$x, d$g)))
z1 <- rnorm(length(d$x)); z2 <- rnorm(length(d$x))
out$aov0 <- try1(cv(williamsTest(aov(x ~ g, data = data.frame(x = d$x, g = d$g)))))
out$aov1 <- try1(cv(williamsTest(aov(x ~ g + z1, data = data.frame(x = d$x, g = d$g, z1 = z1)))))
out$aov2 <- try1(cv(williamsTest(aov(x ~ g + z1 + z2, data = data.frame(x = d$x, g = d$g, z1 = z1, z2 = z2)))))
out$aovb <- try1(cv(williamsTest(aov(x ~ z1 + g, data = data.frame(x = d$x, g = d$g, z1 = z1)))))
# the number of doses: 10, 11, 12
for (m in 9:12) { d <- mk(m, 3, 3); out[[paste0("m", m)]] <- try1(cv(williamsTest(d$x, d$g))) }
# small df: m = 2 with n = 2 (df 3), m = 1 (df 2, 4)
d <- mk(2, 2, 2); out$df3 <- try1(cv(williamsTest(d$x, d$g)))
d <- mk(1, 2, 2); out$df2m1 <- try1(cv(williamsTest(d$x, d$g)))
d <- mk(1, 3, 3); out$df4m1 <- try1(cv(williamsTest(d$x, d$g)))
d <- mk(4, 2, 2); out$df5 <- try1(cv(williamsTest(d$x, d$g)))
d <- mk(2, 400, 400); out$dfbig <- try1(cv(williamsTest(d$x, d$g)))
# n0/ni: w = 1, 2, 3, 6, 7 and 1/2 for m = 2..4
for (w in c(1, 2, 3, 6, 7, 0.5)) for (m in 2:4) { n <- 4; n0 <- n * w; d <- mk(m, n0, n); out[[paste0("w", w, "m", m)]] <- try1(cv(williamsTest(d$x, d$g))) }
# unequal treatments
g <- factor(rep(0:3, c(6, 2, 3, 6))); x <- rnorm(length(g)); out$uneq <- try1(cv(williamsTest(x, g)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
