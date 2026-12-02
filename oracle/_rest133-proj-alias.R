# 1.33.0 experiment 2: proj (aov, lm, aovlist, default; onedf; weights and unweighted.scale), replications (balanced,
# unbalanced, data frame, NA), alias (complete, partial, partial.pattern, formula, no aliasing) and dummy.coef (lm, aov,
# aovlist; interactions, intercept, use.na, contrasts, covariates, poly). Public functions only.
suppressPackageStartupMessages(library(jsonlite))
cv <- function(x) {
  if (is.list(x)) return(lapply(x, cv))
  if (is.null(x)) return(NULL)
  if (is.language(x)) return(format(x))
  if (is.array(x) || is.matrix(x)) return(list(dim = dim(x), dimnames = lapply(dimnames(x), as.vector), values = as.vector(x)))
  list(values = as.vector(x), names = names(x))
}
run <- function(expr) {
  warns <- character(); msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error) && length(val) == 1) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
rec <- function(expr, show = TRUE) {
  r <- run(expr)
  if (!is.null(r$error)) return(r)
  list(value = cv(r$value), warnings = r$warnings, messages = r$messages,
       class = class(r$value), attrs = names(attributes(r$value)),
       print = if (show) tryCatch(capture.output(print(r$value)), error = function(e) paste("print error:", conditionMessage(e))) else NULL)
}
out <- list(version = R.version.string)
options(contrasts = c("contr.helmert", "contr.poly"))
fit <- aov(yield ~ block + N * P * K, npk)
out$proj_aov <- rec(proj(fit))
out$proj_aov_onedf <- rec(proj(fit, onedf = TRUE), FALSE)
out$proj_lm <- rec(proj(lm(yield ~ block + N * P * K, npk)), FALSE)
out$proj_lm_onedf_cols <- run(colnames(proj(lm(yield ~ block + N * P * K, npk), onedf = TRUE)))$value
out$proj_aov_onedf_cols <- run(colnames(proj(fit, onedf = TRUE)))$value
fitE <- aov(yield ~ N * P * K + Error(block), npk)
pE <- proj(fitE)
out$proj_E <- lapply(pE, function(m) list(colnames = colnames(m), dim = dim(m), values = as.vector(m)))
pE1 <- proj(fitE, onedf = TRUE)
out$proj_E_onedf_cols <- lapply(pE1, colnames)
out$proj_E_attrs <- lapply(pE, function(m) names(attributes(m)))
# the sum of the columns is the response; fitted + residuals
p1 <- proj(fit)
out$proj_row_sums_minus_y <- max(abs(rowSums(p1) - npk$yield))
out$proj_cols_ss <- colSums(p1^2)
out$proj_anova_ss <- summary(fit)[[1]][["Sum Sq"]]
# default method (matrix qr and effects)
qrf <- fit
out$proj_default <- rec(proj.default(qrf), FALSE)
# treatment contrasts: terms' columns unchanged
options(contrasts = c("contr.treatment", "contr.poly"))
pT <- proj(aov(yield ~ block + N * P * K, npk))
out$proj_treatment_diff <- max(abs(pT - p1))
options(contrasts = c("contr.helmert", "contr.poly"))
# weights
wts <- rep(c(1, 2, 3, 0.5), 6)
fw <- aov(yield ~ block + N + P, npk, weights = wts)
out$proj_w <- rec(proj(fw), FALSE)
pw <- proj(fw)
pwu <- proj(fw, unweighted.scale = TRUE)
out$proj_w_values <- as.vector(pw)
out$proj_wu_values <- as.vector(pwu)
out$proj_w_ratio <- as.vector(pwu / ifelse(abs(pw) < 1e-12, NA, pw))[1:24]
out$proj_w_colnames <- colnames(pw)
# weight 0
wts0 <- wts; wts0[c(2, 9)] <- 0
fw0 <- aov(yield ~ block + N + P, npk, weights = wts0)
out$proj_w0 <- rec(proj(fw0), FALSE)
# unbalanced
npk2 <- npk[-c(3, 10, 17), ]
fu <- aov(yield ~ block + N * P * K, npk2)
out$proj_unb <- rec(proj(fu), FALSE)
# aliased columns
fal <- aov(yield ~ block + N * P * K, npk)
out$proj_aliased_cols <- run(colnames(proj(fal, onedf = TRUE)))
# NA response
d4 <- npk; d4$yield[5] <- NA
out$proj_na <- rec(proj(aov(yield ~ block + N, d4)), FALSE)
out$proj_na_dim <- run(dim(proj(aov(yield ~ block + N, d4))))$value
# covariate and no intercept
x <- seq_len(24) + (seq_len(24) %% 3)
out$proj_cov <- rec(proj(aov(yield ~ N + x, cbind(npk, x = x))), FALSE)
out$proj_nointercept_cols <- run(colnames(proj(aov(yield ~ N - 1, npk))))
out$proj_nointercept_cols_onedf <- run(colnames(proj(aov(yield ~ N - 1, npk), onedf = TRUE)))
out$proj_intercept_only <- rec(proj(aov(yield ~ 1, npk)), FALSE)
out$proj_intercept_only_dim <- run(dim(proj(aov(yield ~ 1, npk))))$error
# replications
out$rep_npk <- rec(replications(~ . - yield, npk))
out$rep_formula <- rec(replications(yield ~ block + N * P * K, npk))
out$rep_df <- rec(replications(npk[, 1:4]))
out$rep_unb <- rec(replications(~ . - yield, npk2))
out$rep_unb_formula <- rec(replications(yield ~ block + N * P * K, npk2))
g <- data.frame(y = 1:7, a = c("x", "x", "y", "y", "y", "z", "z"), b = c("p", "q", "p", "q", "q", "p", "p"), stringsAsFactors = FALSE)
out$rep_char <- rec(replications(y ~ a * b, g))
out$rep_char_a <- rec(replications(y ~ a + b, g))
g2 <- g; g2$a[2] <- NA
out$rep_na <- rec(replications(y ~ a + b, g2))
out$rep_num <- rec(replications(y ~ a + y, g))
out$rep_terms <- rec(replications(terms(y ~ a * b), g))
out$rep_nested <- rec(replications(y ~ a / b, g))
out$rep_nointercept <- rec(replications(y ~ a - 1, g))
out$rep_one_level <- rec(replications(y ~ a, data.frame(y = 1:4, a = rep("u", 4))))
# alias
op <- options(contrasts = c("contr.helmert", "contr.poly"))
out$alias_npk <- rec(alias(fit))
out$alias_npk_partial <- rec(alias(fit, partial = TRUE))
out$alias_npk_pattern <- rec(alias(fit, partial = TRUE, partial.pattern = TRUE))
out$alias_npk_nocomplete <- rec(alias(fit, complete = FALSE, partial = TRUE))
out$alias_npk_formula <- rec(alias(yield ~ block + N * P * K, npk))
out$alias_names <- names(alias(fit, partial = TRUE))
out$alias_npk_lm <- rec(alias(lm(yield ~ block + N * P * K, npk)))
d <- data.frame(y = c(1, 3, 2, 5, 4, 7, 6, 9), x1 = c(1, 2, 3, 4, 5, 6, 7, 8), x2 = c(2, 4, 6, 8, 10, 12, 14, 16), x3 = c(1, 0, 1, 0, 1, 1, 0, 0))
out$alias_collinear <- rec(alias(lm(y ~ x1 + x2 + x3, d), partial = TRUE))
out$alias_collinear_noint <- rec(alias(lm(y ~ x3 + x1 + I(x1 * 2) + I(x1 + x3), d)))
out$alias_none <- rec(alias(lm(y ~ x1 + x3, d), partial = TRUE))
out$alias_none_complete_null <- is.null(alias(lm(y ~ x1 + x3, d))$Complete)
out$alias_coef_check <- as.vector(coef(lm(y ~ x1 + x2 + x3, d)))
# unbalanced factorial with an empty cell: complete aliasing between the interaction and the main effects
e <- data.frame(y = c(1, 2, 3, 4, 5, 6, 7), A = factor(c("a", "a", "b", "b", "b", "c", "c")), B = factor(c("u", "v", "u", "v", "v", "u", "u")))
out$alias_emptycell <- rec(alias(aov(y ~ A * B, e), partial = TRUE))
# treatment contrasts: the pattern depends on the coding
options(contrasts = c("contr.treatment", "contr.poly"))
out$alias_npk_treatment <- rec(alias(aov(yield ~ block + N * P * K, npk), partial = TRUE))
options(contrasts = c("contr.helmert", "contr.poly"))
# a design with partial aliasing: a half fraction with an added block term correlated with an effect
f <- expand.grid(A = factor(c(-1, 1)), B = factor(c(-1, 1)), C = factor(c(-1, 1)), D = factor(c(-1, 1)))
f <- f[as.numeric(as.character(f$A)) * as.numeric(as.character(f$B)) * as.numeric(as.character(f$C)) * as.numeric(as.character(f$D)) == 1, ]
f$y <- c(5, 7, 6, 9, 8, 12, 9, 11)
out$alias_fraction <- rec(alias(aov(y ~ A * B * C * D, f), partial = TRUE))
# partially aliased: an unbalanced regression
set.seed(3)
u <- data.frame(y = c(2, 3, 5, 4, 6, 8, 7, 9, 11, 10), a = factor(rep(c("p", "q"), 5)), b = factor(c("u", "u", "v", "v", "u", "v", "v", "u", "u", "v")))
out$alias_partial_unb <- rec(alias(aov(y ~ a + b, u), partial = TRUE))
out$alias_partial_unb_pattern <- rec(alias(aov(y ~ a + b, u), partial = TRUE, partial.pattern = TRUE))
# dummy.coef
dc <- function(fit, ...) { r <- run(dummy.coef(fit, ...)); if (!is.null(r$error)) return(r)
  list(value = cv(r$value), warnings = r$warnings, class = class(r$value), print = tryCatch(capture.output(print(r$value)), error = function(e) paste("print error:", conditionMessage(e)))) }
out$dc_npk <- dc(fit)
options(contrasts = c("contr.treatment", "contr.poly"))
out$dc_npk_treatment <- dc(aov(yield ~ block + N * P * K, npk))
options(contrasts = c("contr.sum", "contr.poly"))
out$dc_npk_sum <- dc(aov(yield ~ block + N + P, npk))
options(contrasts = c("contr.helmert", "contr.poly"))
out$dc_npk_usena <- dc(fit, use.na = TRUE)
out$dc_npk_notusena_names <- run(names(dummy.coef(fit)))
out$dc_lm <- dc(lm(yield ~ N * P, npk))
out$dc_lm_cov <- dc(lm(yield ~ N + x, cbind(npk, x = x)))
out$dc_lm_covint <- dc(lm(yield ~ N * x, cbind(npk, x = x)))
out$dc_lm_poly <- dc(lm(yield ~ poly(x, 2), cbind(npk, x = x)))
out$dc_lm_poly_N <- dc(lm(yield ~ N + poly(x, 2), cbind(npk, x = x)))
out$dc_lm_nointercept <- dc(lm(yield ~ N - 1, npk))
out$dc_lm_nointercept2 <- dc(lm(yield ~ N + P - 1, npk))
out$dc_lm_intonly <- dc(lm(yield ~ 1, npk))
out$dc_lm_unb <- dc(lm(yield ~ N * P * K, npk2))
out$dc_lm_empty <- dc(lm(y ~ A * B, e))
out$dc_lm_empty_usena <- dc(lm(y ~ A * B, e), use.na = TRUE)
out$dc_lm_empty_coef <- as.vector(coef(lm(y ~ A * B, e)))
out$dc_lm_ordered <- dc(lm(y ~ o, data.frame(y = c(1, 2, 3, 5, 4, 6), o = factor(rep(c("lo", "mid", "hi"), 2), levels = c("lo", "mid", "hi"), ordered = TRUE))))
out$dc_lm_tolog <- dc(lm(log(yield) ~ N, npk))
out$dc_lm_char <- dc(lm(y ~ a, g))
out$dc_lm_I <- dc(lm(yield ~ N + I(x^2), cbind(npk, x = x)))
out$dc_lm_weights <- dc(lm(yield ~ N + P, npk, weights = wts))
out$dc_lm_glm <- dc(glm(yield ~ N + P, data = npk))
out$dc_aovE <- dc(fitE)
out$dc_aovE_usena <- dc(fitE, use.na = TRUE)
fitE2 <- aov(yield ~ N + K + Error(block / (N + K)), npk)
out$dc_aovE2 <- dc(fitE2)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
