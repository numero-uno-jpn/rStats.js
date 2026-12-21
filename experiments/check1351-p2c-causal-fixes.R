# 1.35.1 P2 (causal): R's values for the regression tests of test/check1351Fixes-p2c.test.ts (the rStats.js errors
# found by experiments/fuzz1351-causal-fns.R). Public calls only; one JSON document.
suppressPackageStartupMessages({ library(jsonlite); library(cobalt); library(WeightIt); library(tableone) })
options(cli.width = 10000)
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "perr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "perr")) list(error = v[[1]], warnings = I(w)) else list(value = v, warnings = I(w))
}
bal <- function(b) list(rows = I(rownames(b$Balance)), type = I(as.character(b$Balance$Type)), diffUn = b$Balance$Diff.Un,
  vRatioUn = b$Balance$V.Ratio.Un, diffAdj = b$Balance$Diff.Adj, obsRows = I(rownames(b$Observations)),
  obsControl = b$Observations$Control, obsTreated = b$Observations$Treated)
tr <- c(1, 0, 1, 0, 0, 1, 0, 0, 1, 0)
x1 <- c(52, 40, 61, 58, 33, 47, 50, 45, 39, 44)
x2 <- c(3, 3, 7, 3, 7, 7, 3, 3, 7, 3)
s <- c("a", "c", "a", "c", "a", "c", "c", "a", "a", "c")
w <- c(1.2, 0.8, 1.5, 1, 0.6, 2, 1.1, 0.9, 1.3, 0.7)
out <- list(
  plain = run(bal(suppressMessages(bal.tab(data.frame(x1 = x1, x2 = x2), treat = tr, un = TRUE, disp.v.ratio = TRUE)))),
  plain_att = run(bal(bal.tab(data.frame(x1 = x1, x2 = x2), treat = tr, estimand = "ATT", un = TRUE, disp.v.ratio = TRUE))),
  weights = run(bal(suppressMessages(bal.tab(data.frame(x1 = x1, s = factor(s, levels = c("c", "b", "a"))), treat = tr, weights = w, un = TRUE, disp.v.ratio = TRUE)))),
  constant = run(bal(suppressMessages(bal.tab(data.frame(x1 = rep(4.5, 10), x2 = x2), treat = tr, weights = w, un = TRUE, disp.v.ratio = TRUE)))),
  wequal = run(unname(weightit(tr ~ x1, data = data.frame(tr = tr, x1 = rep(4.5, 10)), estimand = "ATE", stabilize = TRUE)$weights)),
  trim_groups = run(trim(c(2, 3, 2, 3, 3, 2, 3, 3, 2, 3), at = 0.8, treat = tr)),
  trim_at = run(unname(trim(weightit(tr ~ x1, data = data.frame(tr = tr, x1 = x1), estimand = "ATT"), at = 6)$weights)),
  smd_empty = run(unname(as.vector(ExtractSmd(CreateTableOne(vars = "v", strata = "g", data = data.frame(v = c(1, 2, 1, NA, NA), g = c("a", "a", "a", "b", "b")), factorVars = "v", test = FALSE))))))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
