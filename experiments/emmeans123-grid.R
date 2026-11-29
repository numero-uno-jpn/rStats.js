# emmeans123-grid.R: the reference grid and the marginal means of emmeans for an lm fit (1.23.0, experiment 1).
# Records ref_grid's grid, linear functions (linfct), coefficients and summary; emmeans over one factor with each
# weighting (equal, proportional, outer, cells, flat), `by` for simple effects, `at`, `cov.reduce` and `nuisance`;
# and candidate formulas written for this experiment from the help pages (the mean is L b, its SE sqrt(L V L'),
# the df the residual df, L the weighted average of the grid's model-matrix rows) for comparison.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
emm_info <- function(e) {
  s <- as.data.frame(summary(e))
  list(summary = s, linfct = unname(e@linfct), grid = e@grid, misc_estName = e@misc$estName,
       misc_by = e@misc$by.vars, misc_pri = e@misc$pri.vars)
}

# Unbalanced data: A has 3 levels, B 2, x a covariate. Cell counts 2, 3, 4 / 3, 2, 1.
A <- factor(c("a1", "a1", "a2", "a2", "a2", "a3", "a3", "a3", "a3", "a1", "a1", "a1", "a2", "a2", "a3"))
B <- factor(c("b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b1", "b2", "b2", "b2", "b2", "b2", "b2"))
x <- c(2.1, 3.4, 1.8, 4.0, 2.9, 3.3, 5.1, 2.2, 4.4, 3.8, 1.5, 2.7, 4.9, 3.1, 2.4)
y <- c(10.2, 12.9, 14.1, 17.3, 15.0, 18.8, 23.1, 16.0, 21.5, 13.7, 9.8, 12.2, 20.4, 17.9, 19.6)
d <- data.frame(A = A, B = B, x = x, y = y)
fit <- lm(y ~ A * B + x, data = d)
out$coef <- as.list(coef(fit))
out$vcov <- unname(vcov(fit))
out$df_residual <- df.residual(fit)

# 1. The reference grid.
rg <- ref_grid(fit)
out$rg <- list(grid = rg@grid, linfct = unname(rg@linfct), bhat = unname(rg@bhat), summary = as.data.frame(summary(rg)),
               levels = rg@levels)

# 2. emmeans over A with each weighting.
for (w in c("equal", "proportional", "outer", "cells", "flat")) {
  out[[paste0("A_", w)]] <- run(emm_info(emmeans(fit, ~ A, weights = w)))
}
out$B_equal <- run(emm_info(emmeans(fit, ~ B)))
out$AB <- run(emm_info(emmeans(fit, ~ A * B)))

# 3. Simple effects: by.
out$A_by_B <- run(emm_info(emmeans(fit, ~ A | B)))
out$A_by_B_spec <- run(emm_info(emmeans(fit, "A", by = "B")))

# 4. at and cov.reduce.
out$A_at_x <- run(emm_info(emmeans(fit, ~ A, at = list(x = 2))))
out$A_x_at2 <- run(emm_info(emmeans(fit, ~ A * x, at = list(x = c(2, 4)))))
out$A_covreduce_median <- run(emm_info(emmeans(fit, ~ A, cov.reduce = median)))
out$A_covreduce_range <- run(emm_info(emmeans(fit, ~ A | x, cov.reduce = range)))
out$A_at_B <- run(emm_info(emmeans(fit, ~ A, at = list(B = "b2"))))

# 5. nuisance.
out$A_nuisance_B <- run(emm_info(emmeans(fit, ~ A, nuisance = "B")))
out$A_nuisance_B_prop <- run(emm_info(emmeans(fit, ~ A, nuisance = "B", weights = "proportional")))

# 6. Candidate formulas (written for this experiment): L for A with equal and proportional weights over B.
X <- rg@linfct
g <- rg@grid
b <- coef(fit)
V <- vcov(fit)
cand <- function(wB) {
  L <- t(sapply(levels(A), function(a) {
    rows <- which(g$A == a)
    colSums(X[rows, , drop = FALSE] * wB[as.character(g$B[rows])]) / sum(wB)
  }))
  est <- drop(L %*% b)
  sdv <- sqrt(diag(L %*% V %*% t(L)))
  list(L = unname(L), est = unname(est), sdv = unname(sdv))
}
out$cand_equal <- cand(c(b1 = 1, b2 = 1))
out$cand_prop <- cand(c(b1 = sum(B == "b1"), b2 = sum(B == "b2")))
out$mean_x <- mean(x)

# 7. A covariate in an interaction: emmeans at mean(x) and emtrends-like slopes later.
fit2 <- lm(y ~ A * x, data = d)
out$fit2_A <- run(emm_info(emmeans(fit2, ~ A)))
out$fit2_coef <- as.list(coef(fit2))

# 8. The confidence level and the interval names.
out$A_level90 <- run(as.data.frame(summary(emmeans(fit, ~ A), level = 0.90)))
out$A_infer <- run(as.data.frame(summary(emmeans(fit, ~ A), infer = c(TRUE, TRUE), null = 15)))
out$A_infer_side <- run(as.data.frame(summary(emmeans(fit, ~ A), infer = c(FALSE, TRUE), null = 15, side = ">")))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
