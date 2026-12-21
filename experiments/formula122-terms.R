# formula122-terms.R: transformations, I(), transformed responses, factor(), "." and offset() in model formulas
# (1.22.0, experiment 2). Records the coefficient names (how R prints a call in a term label), the fitted values,
# the predictions on new data, the rows dropped for values the transformation cannot take (log(0), log(-1)), the
# expansion of "." with the response and with other terms, and offset() in the formula and as an argument (in lm
# and in a Poisson glm, with predictions on new data).
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
info <- function(f, newdata = NULL) {
  r <- list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)), n = nobs(f),
            labels = attr(terms(f), "term.labels"), resp = names(f$model)[1], vars = names(f$model))
  if (!is.null(newdata)) r$pred <- unname(predict(f, newdata = newdata))
  r
}
d <- data.frame(
  y = c(3.1, 4.5, 2.2, 6.8, 5.0, 7.7, 3.9, 8.1, 6.2, 9.4, 4.4, 7.0),
  x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12),
  z = c(0.5, 1.5, 0.2, 2.5, 1.1, 3.0, 0.9, 2.2, 1.8, 3.3, 0.7, 2.9),
  cyl = c(4, 6, 8, 4, 6, 8, 4, 6, 8, 4, 6, 8),
  g = c("b", "a", "c", "b", "a", "c", "b", "a", "c", "b", "a", "c"),
  cnt = c(2, 5, 1, 7, 4, 9, 3, 8, 6, 12, 4, 10),
  t = c(1, 2, 1, 3, 2, 3, 1, 2, 2, 4, 1, 3),
  stringsAsFactors = FALSE
)
nd <- data.frame(x = c(2.5, 13), z = c(1, 4), cyl = c(6, 8), g = c("a", "c"), t = c(2, 5), stringsAsFactors = FALSE)
m <- list()

# transformations and their printed names
m$log <- run(info(lm(y ~ log(x), d), nd))
m$log_spacing <- run(info(lm(y ~ log(x+1) + sqrt( z ) + exp(z/4), d), nd))
m$log_base <- run(info(lm(y ~ log(x, base = 2) + log2(x) + log10(x) + log1p(z) + abs(z - 1), d), nd))
m$I_arith <- run(info(lm(y ~ I(x^2) + I(x*z) + I(-x) + I(x/2 + 1), d), nd))
m$I_num <- run(info(lm(y ~ I(x * 1e3) + I(z + 0.50), d), nd))
m$I_logical <- run(info(lm(y ~ I(x > 6), d), nd))
m$pow_no_I <- run(info(lm(y ~ x^2, d), nd))
m$nested <- run(info(lm(y ~ log(sqrt(x)) + I(log(x)^2), d), nd))
m$interaction <- run(info(lm(y ~ log(x) * g, d), nd))
m$interaction_colon <- run(info(lm(y ~ log(x):z, d), nd))
# transformed responses
m$resp_log <- run(info(lm(log(y) ~ x, d), nd))
m$resp_I <- run(info(lm(I(y / 10) ~ x, d), nd))
m$resp_arith <- run(info(lm(y / 10 ~ x, d), nd))
m$resp_sqrt_glm <- run(info(glm(sqrt(cnt) ~ x, data = d), nd))
# values a transformation cannot take
d0 <- d; d0$x[3] <- 0; d0$z[5] <- -1
m$log_zero <- run(info(lm(y ~ log(x), d0)))
m$log_neg <- run(info(lm(y ~ log(z), d0)))
m$sqrt_neg <- run(info(lm(y ~ sqrt(z), d0)))
m$pred_log_zero <- run(unname(predict(lm(y ~ log(x), d), newdata = data.frame(x = c(0, -1, 2)))))
# factor()
m$factor_num <- run(info(lm(y ~ factor(cyl), d), nd))
m$factor_chr <- run(info(lm(y ~ factor(g), d), nd))
m$factor_levels <- run(info(lm(y ~ factor(g, levels = c("c", "a", "b")), d), nd))
m$chr_plain <- run(info(lm(y ~ g, d), nd))
m$factor_new_level <- run(unname(predict(lm(y ~ factor(cyl), d), newdata = data.frame(cyl = 5))))
m$factor_inter <- run(info(lm(y ~ x * factor(cyl), d), nd))
# the dot
d3 <- d[, c("y", "x", "z", "g")]
m$dot <- run(info(lm(y ~ ., d3), nd))
m$dot_minus <- run(info(lm(y ~ . - z, d3), nd))
m$dot_plus_log <- run(info(lm(y ~ . + log(x), d3), nd))
m$dot_sq <- run(info(lm(y ~ .^2, d3), nd))
m$dot_log_resp <- run(info(lm(log(y) ~ ., d3), nd))
m$dot_I_resp <- run(info(lm(I(y + x) ~ ., d3), nd))
m$dot_inter <- run(info(lm(y ~ . * g, d3), nd))
m$dot_glm <- run(info(glm(cnt ~ ., family = poisson, data = d[, c("cnt", "x", "z")]), nd))
# offset: in the formula, as an argument, both, and with new data
m$off_formula <- run(info(glm(cnt ~ x + offset(log(t)), family = poisson, data = d), nd))
m$off_arg <- run({
  f <- glm(cnt ~ x, family = poisson, data = d, offset = log(t))
  list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)),
       pred = run(unname(predict(f, newdata = nd))))
})
m$off_both <- run(info(glm(cnt ~ x + offset(log(t)), family = poisson, data = d, offset = z), nd))
m$off_two <- run(info(glm(cnt ~ x + offset(log(t)) + offset(z), family = poisson, data = d), nd))
m$off_lm <- run(info(lm(y ~ x + offset(2 * z), d), nd))
m$off_resp <- run(unname(predict(glm(cnt ~ x + offset(log(t)), family = poisson, data = d), newdata = nd,
                                 type = "response")))
m$off_only <- run(info(glm(cnt ~ offset(log(t)), family = poisson, data = d), nd))
m$off_dot <- run(info(glm(cnt ~ . + offset(log(t)), family = poisson, data = d[, c("cnt", "x", "t")]), nd))
out$models <- m
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
