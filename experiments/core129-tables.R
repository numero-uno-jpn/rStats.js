# 1.29.0 experiment 2: contingency tables in R: xtabs (formula, counts on the left, weights, missing values, factor
# levels and their order, drop.unused.levels, addNA), ftable (row.vars, col.vars, the order of the flat table),
# addmargins (all margins, some, FUN), prop.table / proportions and margin.table / marginSums (margins 1, 2, both,
# none). Public functions only (log: experiments/core129-log.md).
suppressPackageStartupMessages(library(jsonlite))
tab <- function(t) list(counts = as.numeric(t), dim = dim(t), names = names(dimnames(t)), levels = unname(lapply(dimnames(t), as.vector)))
d <- data.frame(
  a = c("x", "y", "x", "z", "y", "x", NA, "z"),
  b = c("p", "q", "q", "p", "p", "q", "p", NA),
  c = c("u", "u", "v", "v", "u", "v", "u", "v"),
  n = c(3, 1, 2, 5, 4, 2, 7, 1),
  stringsAsFactors = FALSE
)
out <- list()
out$xt_ab <- tab(xtabs(~ a + b, data = d))
out$xt_weighted <- tab(xtabs(n ~ a + b, data = d))
out$xt_one <- tab(xtabs(~ a, data = d))
out$xt_three <- tab(xtabs(~ a + b + c, data = d))
out$xt_addNA <- tab(xtabs(~ a + b, data = d, addNA = TRUE))
d$f <- factor(c("hi", "lo", "lo", "hi", "mid", "lo", "hi", "lo"), levels = c("lo", "mid", "hi", "none"))
out$xt_factor_levels <- tab(xtabs(~ f + c, data = d))
out$xt_drop_unused <- tab(xtabs(~ f + c, data = d, drop.unused.levels = TRUE))
out$xt_numeric_var <- tab(xtabs(~ n + c, data = d))
out$xt_fractional_weights <- tab(xtabs(c(0.5, 1.25, 2, 0, 1, 3.5, 2, 1) ~ a, data = d))
t3 <- xtabs(~ a + b + c, data = d)
ft <- ftable(t3)
out$ftable_default <- list(values = as.vector(t(as.matrix(ft))), nrow = nrow(ft), ncol = ncol(ft), row_vars = lapply(attr(ft, "row.vars"), as.vector), col_vars = lapply(attr(ft, "col.vars"), as.vector))
ft2 <- ftable(t3, row.vars = c("c", "a"))
out$ftable_rowvars <- list(values = as.vector(t(as.matrix(ft2))), nrow = nrow(ft2), ncol = ncol(ft2), row_vars = lapply(attr(ft2, "row.vars"), as.vector), col_vars = lapply(attr(ft2, "col.vars"), as.vector))
ft3 <- ftable(t3, row.vars = 2, col.vars = c(1, 3))
out$ftable_colvars <- list(values = as.vector(t(as.matrix(ft3))), nrow = nrow(ft3), ncol = ncol(ft3), row_vars = lapply(attr(ft3, "row.vars"), as.vector), col_vars = lapply(attr(ft3, "col.vars"), as.vector))
t2 <- xtabs(n ~ a + b, data = d)
out$addmargins_all <- tab(addmargins(t2))
out$addmargins_1 <- tab(addmargins(t2, 1))
out$addmargins_2 <- tab(addmargins(t2, 2))
out$addmargins_three <- tab(addmargins(t3))
out$addmargins_mean <- tab(addmargins(t2, FUN = mean, quiet = TRUE))
out$prop_none <- tab(prop.table(t2))
out$prop_1 <- tab(prop.table(t2, 1))
out$prop_2 <- tab(prop.table(t2, 2))
out$prop_zero_row <- tab(prop.table(xtabs(n ~ f + c, data = d), 1))
out$margin_1 <- tab(margin.table(t2, 1))
out$margin_none <- as.vector(margin.table(t2))
out$margin_13 <- tab(margin.table(t3, c(1, 3)))
out$proportions_same <- isTRUE(all.equal(proportions(t2, 1), prop.table(t2, 1)))
out$marginSums_same <- isTRUE(all.equal(marginSums(t3, 2), margin.table(t3, 2)))
out$version <- R.version.string
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
