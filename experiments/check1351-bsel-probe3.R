# 1.35.1 P3 (tests group B, model selection): when step and stepAIC remove a term whose columns are all aliased (a
# constant covariate) first: by direction, lower scope and marginality (experiments/check1351-bsel-log.md).
# Black-box probes. Run: Rscript --vanilla - < experiments/check1351-bsel-probe3.R
suppressPackageStartupMessages({ library(jsonlite); library(MASS) })
rec <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  if (is.data.frame(v)) v <- c(list(rows = rownames(v)), as.list(v))
  list(value = v, warnings = I(w))
}
d <- data.frame(
  y = c(2.1, 5.3, 1.2, 7.4, 4.1, 3.3, 6.2, 9.1, 2.4, 5.5, 8.3, 6.1),
  x1 = rep(3, 12),
  x2 = c(1.4, -0.3, 0.6, 0.2, -1.2, 0.9, 0.4, -0.8, 1.1, -0.1, 0.7, -0.6),
  x3 = c(-0.4, 0.8, 1.3, -1.0, 0.2, 0.5, -0.7, 1.1, 0.0, -0.3, 0.9, 1.4))
out <- list()
f0 <- lm(y ~ x1 + x2, d)
for (fn in c("step", "stepAIC")) {
  g <- function(...) if (fn == "step") step(...) else stepAIC(...)
  out[[paste0(fn, "_fwd")]] <- rec(g(f0, direction = "forward", trace = 0)$anova)
  out[[paste0(fn, "_fwd_upper")]] <- rec(g(f0, direction = "forward", scope = ~ x1 + x2 + x3, trace = 0)$anova)
  out[[paste0(fn, "_both")]] <- rec(g(f0, trace = 0)$anova)
  out[[paste0(fn, "_both_lower")]] <- rec(g(f0, scope = list(lower = ~ x1, upper = ~ x1 + x2 + x3), trace = 0)$anova)
  out[[paste0(fn, "_back_lower")]] <- rec(g(f0, direction = "backward", scope = list(lower = ~ x1), trace = 0)$anova)
  out[[paste0(fn, "_back_inter")]] <- rec(g(lm(y ~ x1 * x2, d), direction = "backward", trace = 0)$anova)
  out[[paste0(fn, "_back_steps0")]] <- rec(g(f0, direction = "backward", steps = 0, trace = 0)$anova)
  out[[paste0(fn, "_back_steps1")]] <- rec(g(lm(y ~ x1 + x2 + x3, d), direction = "backward", steps = 1, trace = 0)$anova)
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
