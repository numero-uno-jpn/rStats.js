# 1.33.0 experiment 1: model.tables (effects / means, se = TRUE, cterms, balanced and unbalanced designs and its
# warning text, aov with Error strata) and se.contrast (list and matrix contrasts, strata, efficiencies). Public
# functions only (log: experiments/rest133-log.md).
suppressPackageStartupMessages(library(jsonlite))
cv <- function(x) {
  if (is.list(x)) return(lapply(x, cv))
  if (is.null(x)) return(NULL)
  if (is.array(x) || is.matrix(x)) return(list(dim = dim(x), dimnames = lapply(dimnames(x), as.vector), values = as.vector(x)))
  if (is.numeric(x) || is.character(x) || is.logical(x)) return(list(values = as.vector(x), names = names(x)))
  as.character(x)
}
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error) && length(val) == 1) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
mtb <- function(fit, ...) {
  r <- run(model.tables(fit, ...))
  if (!is.null(r$error)) return(r)
  v <- r$value
  list(tables = cv(v[["tables"]]), n = cv(v$n), se = cv(v$se), type = attr(v, "type"), names = names(v),
       print = tryCatch(capture.output(print(v), type = "output"), error = function(e) paste("print error:", conditionMessage(e))), warnings = r$warnings)
}
out <- list(version = R.version.string)
options(contrasts = c("contr.helmert", "contr.poly"))
fit <- aov(yield ~ block + N * P * K, npk)
out$npk_effects <- mtb(fit)
out$npk_means <- mtb(fit, "means")
out$npk_effects_se <- mtb(fit, se = TRUE)
out$npk_means_se <- mtb(fit, "means", se = TRUE)
out$npk_cterms <- mtb(fit, "means", cterms = c("N", "N:P"))
out$npk_cterms_bad <- mtb(fit, "means", cterms = "Z")
out$npk_type_abbrev <- mtb(fit, "m")
out$npk_type_bad <- mtb(fit, "foo")
# the same with treatment contrasts: effects and means do not depend on the coding
options(contrasts = c("contr.treatment", "contr.poly"))
fitT <- aov(yield ~ block + N * P * K, npk)
out$npk_effects_treatment <- mtb(fitT)
out$npk_means_treatment <- mtb(fitT, "means", se = TRUE)
options(contrasts = c("contr.helmert", "contr.poly"))
# strata
fitE <- aov(yield ~ N * P * K + Error(block), npk)
out$npkE_effects <- mtb(fitE)
out$npkE_effects_se <- mtb(fitE, se = TRUE)
out$npkE_means <- mtb(fitE, "means")
out$npkE_means_se <- mtb(fitE, "means", se = TRUE)
fitE2 <- aov(yield ~ N + K + Error(block / (N + K)), npk)
out$npkE2_effects_se <- mtb(fitE2, se = TRUE)
out$npkE2_means <- mtb(fitE2, "means")
# unbalanced
npk2 <- npk[-c(3, 10, 17), ]
fitU <- aov(yield ~ block + N * P * K, npk2)
out$unb_effects <- mtb(fitU)
out$unb_effects_se <- mtb(fitU, se = TRUE)
out$unb_means <- mtb(fitU, "means")
out$unb_means_se <- mtb(fitU, "means", se = TRUE)
fitU1 <- aov(yield ~ N + P, npk2)
out$unb2_effects_se <- mtb(fitU1, se = TRUE)
out$unb2_means <- mtb(fitU1, "means")
# one-way, unequal n
g <- factor(rep(c("a", "b", "c"), c(4, 6, 3)))
y <- c(5.1, 4.8, 5.5, 5.0, 6.2, 6.8, 6.1, 7.0, 6.5, 6.6, 4.1, 3.9, 4.4)
d1 <- data.frame(y, g)
out$oneway_effects_se <- mtb(aov(y ~ g, d1), se = TRUE)
out$oneway_means_se <- mtb(aov(y ~ g, d1), "means", se = TRUE)
# a covariate
d1$x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13) + c(0.3, -0.2, 0.1, 0.4, -0.5, 0.2, 0.0, -0.1, 0.3, 0.2, -0.3, 0.1, 0)
out$cov_effects <- mtb(aov(y ~ g + x, d1))
out$cov_means <- mtb(aov(y ~ g + x, d1), "means")
# an interaction of factor with covariate
out$covint_effects <- mtb(aov(y ~ g * x, d1))
# weights
out$weighted <- mtb(aov(y ~ g, d1, weights = rep(c(1, 2), length.out = 13)))
# an lm fit
out$lm_fit <- mtb(lm(y ~ g, d1))
# missing cell / empty interaction cell
d2 <- data.frame(y = c(1, 2, 3, 4, 5, 6, 7), A = factor(c("a", "a", "b", "b", "b", "c", "c")), B = factor(c("u", "v", "u", "v", "v", "u", "u")))
out$emptycell_effects <- mtb(aov(y ~ A * B, d2))
out$emptycell_means <- mtb(aov(y ~ A * B, d2), "means")
# no intercept
out$nointercept <- mtb(aov(y ~ g - 1, d1))
# one level
d3 <- data.frame(y = c(1, 2, 4, 3), g = factor(rep("a", 4)), h = factor(c("p", "q", "p", "q")))
out$onelevel <- mtb(aov(y ~ g + h, d3))
# a three-way with unequal replication but balanced margins, and NA response
d4 <- npk; d4$yield[5] <- NA
out$na_response <- mtb(aov(yield ~ block + N + P, d4), "means")
# a model with only an intercept
out$intercept_only <- mtb(aov(y ~ 1, d1))
# se.contrast
sc <- function(expr) { r <- run(expr); if (!is.null(r$error)) r else list(value = as.vector(r$value), names = names(r$value), warnings = r$warnings) }
N <- npk$N; P <- npk$P; K <- npk$K
fit1 <- aov(yield ~ block + N + K, data = npk)
out$sc_list <- sc(se.contrast(fit1, list(N == "0", N == "1"), data = npk))
cont <- matrix(c(-1, 1), 2, 1, dimnames = list(NULL, "N"))
out$sc_matrix <- sc(se.contrast(fit1, cont[N, , drop = FALSE] / 12, data = npk))
out$sc_list_coef <- sc(se.contrast(fit1, list(N == "0", N == "1"), coef = c(0.5, -0.5), data = npk))
out$sc_list_coef_bad <- sc(se.contrast(fit1, list(N == "0", N == "1"), coef = c(1, 1), data = npk))
out$sc_matrix_nonzero <- sc(se.contrast(fit1, matrix(rep(1 / 24, 24), 24, 1), data = npk))
out$sc_three <- sc(se.contrast(fit1, list(N == "0", N == "1", K == "1"), coef = c(1, 1, -2), data = npk))
out$sc_overlap <- sc(se.contrast(fit1, list(N == "0" & K == "0", N == "0"), data = npk))
out$sc_nodata <- sc(se.contrast(fit1, list(N == "0", N == "1")))
out$sc_multi <- sc(se.contrast(aov(yield ~ N + K + Error(block / (N + K)), data = npk), list(N == "0", N == "1")))
# Kirk
score <- c(12, 8,10, 6, 8, 4,10,12, 8, 6,10,14, 9, 7, 9, 5,11,12, 7,13, 9, 9, 5,11, 8, 7, 3, 8,12,10,13,14,19, 9,16,14)
A <- gl(2, 18, labels = c("a1", "a2"))
B <- rep(gl(3, 6, labels = c("b1", "b2", "b3")), 2)
fk <- aov(score ~ A * B)
cont <- c(1, -1)[A] * c(1, -1, 0)[B]
out$kirk_value <- sum(cont * score)
out$kirk_se <- sc(se.contrast(fk, as.matrix(cont)))
cont3 <- c(1, -1)[A] * cbind(c(1, -1, 0), c(1, 0, -1), c(0, 1, -1))[B, ]
out$kirk_se3 <- sc(se.contrast(fk, cont3))
# Yates, efficiencies
Block <- gl(8, 4)
A2 <- factor(c(0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1))
B2 <- factor(c(0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1))
C2 <- factor(c(0,1,1,0,1,0,0,1,0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,1,1,0,0))
Yield <- c(101, 373, 398, 291, 312, 106, 265, 450, 106, 306, 324, 449, 272, 89, 407, 338, 87, 324, 279, 471, 323, 128, 423, 334, 131, 103, 445, 437, 324, 361, 302, 272)
aovdat <- data.frame(Block, A = A2, B = B2, C = C2, Yield)
fy <- aov(Yield ~ A + B * C + Error(Block), data = aovdat)
cont1 <- c(-1, 1)[A2] / 32
cont2 <- c(-1, 1)[B2] * c(-1, 1)[C2] / 32
contY <- cbind(A = cont1, BC = cont2)
out$yates_values <- colSums(contY * Yield)
out$yates_se <- sc(se.contrast(fy, as.matrix(contY)))
out$yates_effects <- mtb(fy)
out$yates_effects_se <- mtb(fy, se = TRUE)
out$yates_means <- mtb(fy, "means")
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
