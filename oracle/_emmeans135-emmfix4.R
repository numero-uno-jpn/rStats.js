# feat135-emmfix-4.R: emmfix experiment 4. For the lmer fit of experiment 3 (ubds with three empty cells and a random
# intercept), whose term A:B:C has R's df2 67.02 against rStats.js's 67.07 (three non-estimable directions): the null
# basis of the grid (its slot nbasis), the linear functions of the interaction contrasts of A:B:C, and the null basis
# of the full model matrix by estimability::nonest.basis; so that the construction of the estimable part can be
# compared step by step.
library(jsonlite)
library(emmeans)
library(lme4)
library(estimability)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
num <- function(v) I(sprintf("%.17g", as.vector(v)))
mat <- function(m) { m <- as.matrix(m); list(nrow = nrow(m), ncol = ncol(m), byrow = num(t(m)), colnames = I(as.character(colnames(m)))) }
ube <- new.env()
data("ubds", package = "emmeans", envir = ube)
ub <- ube[["ubds"]]
low3 <- unlist(attr(ub, "cells")[1:3])
ub$S <- factor(rep(c("s1", "s2", "s3", "s4", "s5"), 20))
ub$ys <- ub$y + 2 * c(0.8, -0.5, 1.1, -0.9, 0.3)[as.integer(ub$S)]
u <- ub[-low3, ]
m <- lmer(ys ~ A * B * C + (1 | S), data = u)
rg <- ref_grid(m)
out$nbasis <- mat(rg@nbasis)
out$nonest <- mat(nonest.basis(model.matrix(lm(ys ~ A * B * C, data = u))))
out$abc <- mat(contrast(emmeans(rg, ~ A * B * C), interaction = "consec")@linfct)
out$coef <- I(names(fixef(m)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
